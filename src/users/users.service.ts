import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './user.schema';
import * as bcrypt from 'bcrypt';
import { UserRole } from './user.schema';

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).exec();
  }

  async createUser(
    email: string,
    password: string,
    name?: string,
    role: UserRole = UserRole.USER,
  ): Promise<UserDocument> {
    const hashed = await bcrypt.hash(password, 10);
    const created = new this.userModel({ email, password: hashed, name, role });
    return created.save();
  }
}
