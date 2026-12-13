import { User, type IUser, type UserRole } from "../models/user.model.js";
import type { RegisterInput } from "../validators/auth.validator.js";

export const userRepository = {
  async findByEmail(email: string): Promise<IUser | null> {
    // Explicitly select password since the schema uses select: false
    return User.findOne({ email }).select("+password").exec();
  },

  async findByEmailWithoutPassword(email: string): Promise<IUser | null> {
    return User.findOne({ email }).exec();
  },

  async findById(id: string): Promise<IUser | null> {
    return User.findById(id).exec();
  },

  async create(data: RegisterInput, role: UserRole = "user"): Promise<IUser> {
    const user = new User({ ...data, role });
    return user.save();
  },

  async emailExists(email: string): Promise<boolean> {
    const count = await User.countDocuments({ email }).exec();
    return count > 0;
  },
};
