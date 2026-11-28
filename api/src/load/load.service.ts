import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { parse } from 'csv-parse/sync';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Role, ImportStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  alignColumns,
  CSV_COLUMNS,
  NormalizedRow,
  normalizeRow,
} from './csv-row';

export interface LoadIssue {
  lineNumber: number;
  sourceId: string;
  reason: string;
}

export interface LoadSummary {
  csvPath: string;
  rowsRead: number;
  categories: number;
  subCategories: number;
  products: number;
  users: number;
  duplicates: number;
  rejected: LoadIssue[];
  warnings: LoadIssue[];
}

interface StagingRow {
  lineNumber: number;
  rawData: { raw: string; fields: string[] };
  status: ImportStatus;
  reason: string | null;
}

// Usuarios de prueba (CLAUDE.md). Contraseña legible: lo exige la prueba.
const SEED_USERS = [
  { username: 'admin@prueba.local', password: 'Admin123!', role: Role.admin },
  {
    username: 'manager@prueba.local',
    password: 'Manager123!',
    role: Role.manager,
  },
];

const DEFAULT_CSV_PATH = '../data/productos.csv';

@Injectable()
export class LoadService {
  private readonly logger = new Logger(LoadService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  /** Ruta del CSV: CSV_PATH o, por defecto, data/productos.csv del repo (relativa a api/). */
  private csvPath(): string {
    return resolve(
      process.cwd(),
      this.config.get<string>('CSV_PATH') || DEFAULT_CSV_PATH,
    );
  }

  async run(): Promise<LoadSummary> {
    const csvPath = this.csvPath();
    const content = await readFile(csvPath, 'utf8');

    // Sin trim en el parser: el texto crudo se guarda tal cual en staging y el trim
    // se aplica al normalizar (así la coma sin comillas del Id 118 conserva su espacio).
    const records = parse(content, {
      bom: true,
      relax_column_count: true,
      skip_empty_lines: true,
      raw: true,
      info: true,
    }) as unknown as {
      record: string[];
      raw: string;
      info: { lines: number };
    }[];

    const [header, ...dataRows] = records;
    if (
      !header ||
      header.record.map((h) => h.trim()).join(',') !== CSV_COLUMNS.join(',')
    ) {
      throw new Error(
        `Encabezado inesperado en ${csvPath}: ${header?.raw ?? '(vacío)'}`,
      );
    }

    const staging: StagingRow[] = [];
    const valid: { lineNumber: number; row: NormalizedRow }[] = [];
    const rejected: LoadIssue[] = [];
    const warnings: LoadIssue[] = [];
    const seenRows = new Map<string, number>(); // fila completa -> línea de su primera aparición
    const seenUpc = new Map<string, { lineNumber: number; sourceId: string }>();
    let duplicates = 0;

    for (const { record, raw, info } of dataRows) {
      const lineNumber = info.lines;
      const sourceId = (record[0] ?? '').trim();
      const stage = (status: ImportStatus, reason: string | null) =>
        staging.push({
          lineNumber,
          rawData: { raw: raw.replace(/\r?\n$/, ''), fields: record },
          status,
          reason,
        });
      const reject = (reason: string) => {
        rejected.push({ lineNumber, sourceId, reason });
        stage(ImportStatus.rejected, reason);
      };

      const cells = alignColumns(record);
      if (!cells) {
        reject(
          `La fila tiene ${record.length} columnas; se esperaban ${CSV_COLUMNS.length}`,
        );
        continue;
      }

      const rowKey = cells.map((c) => c.trim()).join('\u0000');
      const firstLine = seenRows.get(rowKey);
      if (firstLine !== undefined) {
        duplicates++;
        stage(ImportStatus.duplicate, `Fila idéntica a la línea ${firstLine}`);
        continue;
      }
      seenRows.set(rowKey, lineNumber);

      const result = normalizeRow(cells);
      if (!result.ok) {
        reject(result.reason);
        continue;
      }

      const previous = seenUpc.get(result.row.upcCode);
      if (previous) {
        reject(
          `UpcCode ${result.row.upcCode} duplicado: ya se cargó en la línea ${previous.lineNumber} (Id ${previous.sourceId}); gana la primera aparición`,
        );
        continue;
      }
      seenUpc.set(result.row.upcCode, { lineNumber, sourceId });

      if (cells !== record) {
        result.warnings.push(
          `La fila tiene ${record.length} columnas: las sobrantes se unieron en UpcDescription ("${result.row.upcDescription}")`,
        );
      }
      for (const w of result.warnings)
        warnings.push({ lineNumber, sourceId, reason: w });
      valid.push({ lineNumber, row: result.row });
      stage(
        ImportStatus.loaded,
        result.warnings.length ? result.warnings.join('; ') : null,
      );
    }

    // Catálogos derivados solo de las filas válidas.
    const categories = [
      ...new Set(valid.map((v) => v.row.categoryCode)),
    ].sort();
    const subCategories = [
      ...new Map(
        valid.map((v) => [
          `${v.row.categoryCode}|${v.row.subCategoryCode}`,
          { categoryCode: v.row.categoryCode, code: v.row.subCategoryCode },
        ]),
      ).values(),
    ];

    await this.prisma.$transaction(
      async (tx) => {
        // Staging: se reemplaza en cada ejecución (idempotente).
        await tx.csvImportRow.deleteMany();
        await tx.csvImportRow.createMany({ data: staging });

        await tx.category.createMany({
          data: categories.map((code) => ({ code })),
          skipDuplicates: true,
        });
        await tx.subCategory.createMany({
          data: subCategories,
          skipDuplicates: true,
        });

        for (const { row } of valid) {
          const data = { ...row, upcCode: BigInt(row.upcCode) };
          await tx.product.upsert({
            where: { upcCode: data.upcCode },
            create: data,
            update: data,
          });
        }

        for (const user of SEED_USERS) {
          await tx.user.upsert({
            where: { username: user.username },
            create: user,
            update: { password: user.password, role: user.role },
          });
        }
      },
      { timeout: 60_000 },
    );

    const summary: LoadSummary = {
      csvPath,
      rowsRead: dataRows.length,
      categories: categories.length,
      subCategories: subCategories.length,
      products: valid.length,
      users: SEED_USERS.length,
      duplicates,
      rejected,
      warnings,
    };
    this.logger.log(
      `Carga: ${summary.rowsRead} filas, ${summary.products} productos, ${duplicates} duplicadas, ${rejected.length} rechazadas, ${warnings.length} warnings`,
    );
    return summary;
  }
}
