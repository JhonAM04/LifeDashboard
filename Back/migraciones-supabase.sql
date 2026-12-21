-- Migraciones pendientes de Life Dashboard para Supabase (SQL Editor). Ejecutar UNA sola vez, en este orden.
-- Antes, para confirmar que la última aplicada es AddFeedbackReports:
--   SELECT "MigrationId" FROM "__EFMigrationsHistory" ORDER BY "MigrationId";

-- 20261006144629_AddInstallments
BEGIN;

ALTER TABLE "Subscriptions" ADD "InstallmentsDone" integer NOT NULL DEFAULT 0;
ALTER TABLE "Subscriptions" ADD "Principal" numeric;
ALTER TABLE "Subscriptions" ADD "TotalInstallments" integer;
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261006144629_AddInstallments', '10.0.12');

COMMIT;

-- 20261006154043_AddStatementImportAndBanks
BEGIN;

ALTER TABLE "Subscriptions" ADD "BankId" uuid;
ALTER TABLE "Incomes" ADD "BankId" uuid;
ALTER TABLE "Incomes" ADD "ImportKey" text;
ALTER TABLE "Incomes" ADD "IsImported" boolean NOT NULL DEFAULT FALSE;
ALTER TABLE "Expenses" ADD "BankId" uuid;
ALTER TABLE "Expenses" ADD "ExchangeRate" numeric;
ALTER TABLE "Expenses" ADD "ImportKey" text;
ALTER TABLE "Expenses" ADD "IsImported" boolean NOT NULL DEFAULT FALSE;
ALTER TABLE "Expenses" ADD "OriginalAmount" numeric;
ALTER TABLE "Expenses" ADD "OriginalCurrency" text;
CREATE TABLE "Banks" (
    "Id" uuid NOT NULL,
    "Name" text NOT NULL,
    "CreatedAt" timestamp with time zone NOT NULL,
    "UserId" uuid NOT NULL,
    CONSTRAINT "PK_Banks" PRIMARY KEY ("Id"),
    CONSTRAINT "FK_Banks_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE CASCADE
);
CREATE INDEX "IX_Subscriptions_BankId" ON "Subscriptions" ("BankId");
CREATE INDEX "IX_Incomes_BankId" ON "Incomes" ("BankId");
CREATE UNIQUE INDEX "IX_Incomes_UserId_ImportKey" ON "Incomes" ("UserId", "ImportKey") WHERE "ImportKey" IS NOT NULL;
CREATE INDEX "IX_Expenses_BankId" ON "Expenses" ("BankId");
CREATE UNIQUE INDEX "IX_Expenses_UserId_ImportKey" ON "Expenses" ("UserId", "ImportKey") WHERE "ImportKey" IS NOT NULL;
CREATE UNIQUE INDEX "IX_Banks_UserId_Name" ON "Banks" ("UserId", "Name");
ALTER TABLE "Expenses" ADD CONSTRAINT "FK_Expenses_Banks_BankId" FOREIGN KEY ("BankId") REFERENCES "Banks" ("Id") ON DELETE SET NULL;
ALTER TABLE "Incomes" ADD CONSTRAINT "FK_Incomes_Banks_BankId" FOREIGN KEY ("BankId") REFERENCES "Banks" ("Id") ON DELETE SET NULL;
ALTER TABLE "Subscriptions" ADD CONSTRAINT "FK_Subscriptions_Banks_BankId" FOREIGN KEY ("BankId") REFERENCES "Banks" ("Id") ON DELETE SET NULL;
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261006154043_AddStatementImportAndBanks', '10.0.12');

COMMIT;

-- 20261006170300_AddUserPreferences
BEGIN;

CREATE TABLE "UserPreferences" (
    "UserId" uuid NOT NULL,
    "Background" character varying(20) NOT NULL,
    "TextSize" character varying(20) NOT NULL,
    "TextColor" character varying(20) NOT NULL,
    "FontFamily" character varying(20) NOT NULL,
    "PerformanceMode" boolean NOT NULL,
    "UpdatedAt" timestamp with time zone NOT NULL,
    CONSTRAINT "PK_UserPreferences" PRIMARY KEY ("UserId"),
    CONSTRAINT "FK_UserPreferences_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE CASCADE
);
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261006170300_AddUserPreferences', '10.0.12');

COMMIT;

-- 20261009150528_AddCurrencies
BEGIN;

ALTER TABLE "Users" ADD "Currency" character varying(3) NOT NULL DEFAULT 'PEN';
ALTER TABLE "Subscriptions" ADD "Currency" character varying(3);
ALTER TABLE "Incomes" ADD "ExchangeRate" numeric;
ALTER TABLE "Incomes" ADD "OriginalAmount" numeric;
ALTER TABLE "Incomes" ADD "OriginalCurrency" character varying(3);
CREATE TABLE "ExchangeRates" (
    "Code" character varying(3) NOT NULL,
    "PerUsd" numeric NOT NULL,
    "FetchedAt" timestamp with time zone NOT NULL,
    "Source" character varying(40) NOT NULL,
    CONSTRAINT "PK_ExchangeRates" PRIMARY KEY ("Code")
);
INSERT INTO "__EFMigrationsHistory" ("MigrationId", "ProductVersion")
VALUES ('20261009150528_AddCurrencies', '10.0.12');

COMMIT;
