-- CreateEnum
CREATE TYPE "Role" AS ENUM ('admin', 'manager');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('loaded', 'duplicate', 'rejected');

-- CreateTable
CREATE TABLE "category" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(20) NOT NULL,

    CONSTRAINT "category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sub_category" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "category_code" VARCHAR(20) NOT NULL,

    CONSTRAINT "sub_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product" (
    "id" SERIAL NOT NULL,
    "source_id" INTEGER,
    "upc_code" BIGINT NOT NULL,
    "upc_description" TEXT,
    "category_code" VARCHAR(20) NOT NULL,
    "sub_category_code" VARCHAR(30) NOT NULL,
    "date_added" TIMESTAMPTZ(0),
    "updated_date" TIMESTAMPTZ(0),
    "added_by" VARCHAR(100),
    "modified_by" VARCHAR(100),

    CONSTRAINT "product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_user" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(100) NOT NULL,
    "password" VARCHAR(100) NOT NULL,
    "role" "Role" NOT NULL,

    CONSTRAINT "app_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "csv_import_row" (
    "id" SERIAL NOT NULL,
    "line_number" INTEGER NOT NULL,
    "raw_data" JSONB NOT NULL,
    "status" "ImportStatus" NOT NULL,
    "reason" TEXT,
    "imported_at" TIMESTAMPTZ(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "csv_import_row_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "category_code_key" ON "category"("code");

-- CreateIndex
CREATE INDEX "sub_category_category_code_idx" ON "sub_category"("category_code");

-- CreateIndex
CREATE UNIQUE INDEX "sub_category_category_code_code_key" ON "sub_category"("category_code", "code");

-- CreateIndex
CREATE UNIQUE INDEX "product_upc_code_key" ON "product"("upc_code");

-- CreateIndex
CREATE INDEX "product_category_code_sub_category_code_idx" ON "product"("category_code", "sub_category_code");

-- CreateIndex
CREATE UNIQUE INDEX "app_user_username_key" ON "app_user"("username");

-- CreateIndex
CREATE UNIQUE INDEX "csv_import_row_line_number_key" ON "csv_import_row"("line_number");

-- CreateIndex
CREATE INDEX "csv_import_row_status_idx" ON "csv_import_row"("status");

-- AddForeignKey
ALTER TABLE "sub_category" ADD CONSTRAINT "sub_category_category_code_fkey" FOREIGN KEY ("category_code") REFERENCES "category"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product" ADD CONSTRAINT "product_category_code_sub_category_code_fkey" FOREIGN KEY ("category_code", "sub_category_code") REFERENCES "sub_category"("category_code", "code") ON DELETE RESTRICT ON UPDATE CASCADE;
