import bcrypt from "bcryptjs";
import { User } from "../../../src/models/user.model";
import { seedAdmin } from "../../../src/scripts/seedAdmin";
import {
  clearCollections,
  connectTestDB,
  disconnectTestDB,
} from "../../setup/db";

beforeAll(async () => {
  await connectTestDB();
});

afterAll(async () => {
  await disconnectTestDB();
});

afterEach(async () => {
  await clearCollections();
});

describe("seedAdmin", () => {
  it("creates an admin user using provided credentials with a hashed password", async () => {
    const result = await seedAdmin({
      name: "Super Admin",
      email: "admin@example.com",
      password: "AdminPassword123!",
    });

    expect(result.created).toBe(true);
    expect(result.user.email).toBe("admin@example.com");
    expect(result.user.name).toBe("Super Admin");
    expect(result.user.role).toBe("admin");

    const stored = await User.findOne({ email: "admin@example.com" })
      .select("+password")
      .exec();
    expect(stored).not.toBeNull();
    expect(stored?.role).toBe("admin");
    expect(stored?.password).not.toBe("AdminPassword123!");
    const passwordMatches = await bcrypt.compare(
      "AdminPassword123!",
      stored?.password ?? ""
    );
    expect(passwordMatches).toBe(true);
  });

  it("is idempotent — does not create a duplicate if the admin email already exists", async () => {
    const config = {
      name: "Super Admin",
      email: "admin@example.com",
      password: "AdminPassword123!",
    };

    const first = await seedAdmin(config);
    const second = await seedAdmin(config);

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);

    const count = await User.countDocuments({ email: "admin@example.com" });
    expect(count).toBe(1);
  });

  it("throws an error when required admin email or password is missing", async () => {
    await expect(
      seedAdmin({ name: "Admin", email: "", password: "AdminPassword123!" })
    ).rejects.toThrow(/ADMIN_EMAIL/i);

    await expect(
      seedAdmin({ name: "Admin", email: "admin@example.com", password: "" })
    ).rejects.toThrow(/ADMIN_PASSWORD/i);
  });
});

