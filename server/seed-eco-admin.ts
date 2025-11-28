import { storage } from "./storage";
import bcrypt from "bcryptjs";

// Default eco-admin credentials
const DEFAULT_ECO_ADMIN_EMAIL = "nadeem.mohammed@deffinity.com";
const DEFAULT_ECO_ADMIN_PASSWORD = "Nadeem123#!";
const DEFAULT_ECO_ADMIN_FIRST_NAME = "Nadeem";
const DEFAULT_ECO_ADMIN_LAST_NAME = "Mohammed";

export async function seedEcoAdmin() {
  console.log("Seeding eco-admin user...");

  // Check if eco-admin already exists
  let ecoAdmin = await storage.getUserByEmail(DEFAULT_ECO_ADMIN_EMAIL);
  
  if (ecoAdmin) {
    // Check if it's already an eco-admin
    if (ecoAdmin.role === "eco_admin") {
      console.log(`Eco-admin user already exists: ${ecoAdmin.email}`);
      
      // Ensure password is set (update if missing)
      if (!ecoAdmin.passwordHash) {
        const passwordHash = await bcrypt.hash(DEFAULT_ECO_ADMIN_PASSWORD, 10);
        await storage.updateUser(ecoAdmin.id, {
          passwordHash,
          passwordSetAt: new Date(),
        });
        console.log(`✓ Set password for eco-admin: ${ecoAdmin.email}`);
      }
      
      return ecoAdmin;
    } else {
      // User exists but is not eco-admin - update role
      console.log(`Updating existing user to eco-admin: ${ecoAdmin.email}`);
      ecoAdmin = await storage.updateUser(ecoAdmin.id, {
        role: "eco_admin",
        orgId: null, // Eco-admins are not tied to organizations
      });
      console.log(`✓ Updated user to eco-admin: ${ecoAdmin?.email}`);
      return ecoAdmin;
    }
  }

  // Create new eco-admin user
  const passwordHash = await bcrypt.hash(DEFAULT_ECO_ADMIN_PASSWORD, 10);
  
  ecoAdmin = await storage.createUser({
    email: DEFAULT_ECO_ADMIN_EMAIL,
    firstName: DEFAULT_ECO_ADMIN_FIRST_NAME,
    lastName: DEFAULT_ECO_ADMIN_LAST_NAME,
    role: "eco_admin",
    orgId: null, // Eco-admins are platform administrators, not tied to organizations
    passwordHash,
    passwordSetAt: new Date(),
  });

  console.log(`✓ Created eco-admin user: ${ecoAdmin.email}`);
  console.log(`  Email: ${DEFAULT_ECO_ADMIN_EMAIL}`);
  console.log(`  Password: ${DEFAULT_ECO_ADMIN_PASSWORD}`);
  console.log(`  ⚠️  Please change the default password after first login!`);
  
  return ecoAdmin;
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedEcoAdmin()
    .then(() => {
      console.log("Eco-admin seeding complete!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Error seeding eco-admin:", error);
      process.exit(1);
    });
}

