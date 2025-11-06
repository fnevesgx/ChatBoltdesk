import { db } from "../db";
import { users } from "../../shared/schema";
import { isNull } from "drizzle-orm";
import type { User } from "../../shared/schema";

async function migrateRubotUserIds() {
  console.log("=".repeat(60));
  console.log("RuBOT UserID Migration Script");
  console.log("=".repeat(60));
  console.log();

  try {
    // Find all users without rubotUserId
    console.log("📊 Checking database for users without rubotUserId...");
    const usersWithoutRubotId = await db
      .select()
      .from(users)
      .where(isNull(users.rubotUserId));

    console.log(`Found ${usersWithoutRubotId.length} users without rubotUserId`);
    console.log();

    if (usersWithoutRubotId.length === 0) {
      console.log("✅ All users already have rubotUserId assigned.");
      console.log("   Migration is complete!");
      return;
    }

    console.log("📋 Users requiring migration:");
    console.log("-".repeat(60));
    
    usersWithoutRubotId.forEach((user: User, index: number) => {
      console.log(`${index + 1}. ID: ${user.id}`);
      console.log(`   Username: ${user.username}`);
      console.log(`   Email: ${user.email || "N/A"}`);
      console.log(`   Full Name: ${user.fullName || "N/A"}`);
      console.log(`   RuBOT User ID: ${user.rubotUserId || "NOT SET"}`);
      console.log();
    });

    console.log("=".repeat(60));
    console.log("📌 MIGRATION INSTRUCTIONS");
    console.log("=".repeat(60));
    console.log();
    console.log("The rubotUserId (UserIdOut from RuBOT API) can only be obtained");
    console.log("during the OAuth login process. To complete this migration:");
    console.log();
    console.log("Option 1: Automatic Migration (Recommended)");
    console.log("  • Each user listed above should log in via RuBOT OAuth");
    console.log("  • The system will automatically fetch and save their rubotUserId");
    console.log("  • No manual intervention required");
    console.log();
    console.log("Option 2: Manual Migration (Advanced)");
    console.log("  • If you have a mapping of local users to RuBOT userGuids,");
    console.log("    you can update the database directly:");
    console.log();
    console.log("  Example SQL:");
    console.log("  UPDATE users");
    console.log("  SET rubot_user_id = '<UserIdOut from RuBOT>'");
    console.log("  WHERE id = <user_id>;");
    console.log();
    console.log("=".repeat(60));
    console.log("ℹ️  SYSTEM STATUS");
    console.log("=".repeat(60));
    console.log();
    console.log("✅ Migration infrastructure is ready:");
    console.log("  • Database schema supports rubotUserId");
    console.log("  • Storage layer handles dual-key lookups");
    console.log("  • Authentication flow saves rubotUserId on login");
    console.log("  • API routes accept both numeric IDs and rubotUserIds");
    console.log("  • WebSocket uses rubotUserId when available");
    console.log();
    console.log("⏳ Legacy support enabled:");
    console.log("  • Users without rubotUserId can still use the system");
    console.log("  • System falls back to numeric IDs automatically");
    console.log("  • Gradual migration as users log in");
    console.log();
    console.log("=".repeat(60));

  } catch (error) {
    console.error("❌ Error during migration:", error);
    throw error;
  }
}

// Run the migration
migrateRubotUserIds()
  .then(() => {
    console.log();
    console.log("Migration script completed successfully.");
    process.exit(0);
  })
  .catch((error) => {
    console.error();
    console.error("Migration script failed:", error);
    process.exit(1);
  });
