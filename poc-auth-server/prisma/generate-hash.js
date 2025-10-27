import bcrypt from "bcryptjs";

async function generateHash() {
  const password = "password123";
  const hash = await bcrypt.hash(password, 10);
  console.log("Hashed password:", hash);
}

generateHash().catch(console.error);