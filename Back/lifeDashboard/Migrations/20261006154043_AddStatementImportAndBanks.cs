using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace lifeDashboard.Migrations
{
    /// <inheritdoc />
    public partial class AddStatementImportAndBanks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "BankId",
                table: "Subscriptions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "BankId",
                table: "Incomes",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ImportKey",
                table: "Incomes",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsImported",
                table: "Incomes",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "BankId",
                table: "Expenses",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "ExchangeRate",
                table: "Expenses",
                type: "numeric",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ImportKey",
                table: "Expenses",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsImported",
                table: "Expenses",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<decimal>(
                name: "OriginalAmount",
                table: "Expenses",
                type: "numeric",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OriginalCurrency",
                table: "Expenses",
                type: "text",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Banks",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Banks", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Banks_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Subscriptions_BankId",
                table: "Subscriptions",
                column: "BankId");

            migrationBuilder.CreateIndex(
                name: "IX_Incomes_BankId",
                table: "Incomes",
                column: "BankId");

            migrationBuilder.CreateIndex(
                name: "IX_Incomes_UserId_ImportKey",
                table: "Incomes",
                columns: new[] { "UserId", "ImportKey" },
                unique: true,
                filter: "\"ImportKey\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Expenses_BankId",
                table: "Expenses",
                column: "BankId");

            migrationBuilder.CreateIndex(
                name: "IX_Expenses_UserId_ImportKey",
                table: "Expenses",
                columns: new[] { "UserId", "ImportKey" },
                unique: true,
                filter: "\"ImportKey\" IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Banks_UserId_Name",
                table: "Banks",
                columns: new[] { "UserId", "Name" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Expenses_Banks_BankId",
                table: "Expenses",
                column: "BankId",
                principalTable: "Banks",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Incomes_Banks_BankId",
                table: "Incomes",
                column: "BankId",
                principalTable: "Banks",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Subscriptions_Banks_BankId",
                table: "Subscriptions",
                column: "BankId",
                principalTable: "Banks",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Expenses_Banks_BankId",
                table: "Expenses");

            migrationBuilder.DropForeignKey(
                name: "FK_Incomes_Banks_BankId",
                table: "Incomes");

            migrationBuilder.DropForeignKey(
                name: "FK_Subscriptions_Banks_BankId",
                table: "Subscriptions");

            migrationBuilder.DropTable(
                name: "Banks");

            migrationBuilder.DropIndex(
                name: "IX_Subscriptions_BankId",
                table: "Subscriptions");

            migrationBuilder.DropIndex(
                name: "IX_Incomes_BankId",
                table: "Incomes");

            migrationBuilder.DropIndex(
                name: "IX_Incomes_UserId_ImportKey",
                table: "Incomes");

            migrationBuilder.DropIndex(
                name: "IX_Expenses_BankId",
                table: "Expenses");

            migrationBuilder.DropIndex(
                name: "IX_Expenses_UserId_ImportKey",
                table: "Expenses");

            migrationBuilder.DropColumn(
                name: "BankId",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "BankId",
                table: "Incomes");

            migrationBuilder.DropColumn(
                name: "ImportKey",
                table: "Incomes");

            migrationBuilder.DropColumn(
                name: "IsImported",
                table: "Incomes");

            migrationBuilder.DropColumn(
                name: "BankId",
                table: "Expenses");

            migrationBuilder.DropColumn(
                name: "ExchangeRate",
                table: "Expenses");

            migrationBuilder.DropColumn(
                name: "ImportKey",
                table: "Expenses");

            migrationBuilder.DropColumn(
                name: "IsImported",
                table: "Expenses");

            migrationBuilder.DropColumn(
                name: "OriginalAmount",
                table: "Expenses");

            migrationBuilder.DropColumn(
                name: "OriginalCurrency",
                table: "Expenses");
        }
    }
}
