import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { UsersService } from '../users/users.service';
import { UserDocument, UserRole } from '../users/user.schema';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  private async validateUser(
    email: string,
    password: string,
  ): Promise<Omit<UserDocument, 'password'> | Record<string, unknown>> {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Kullanıcı bulunamadı');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new UnauthorizedException('Şifre hatalı');
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const userObject = user.toObject();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars,@typescript-eslint/no-unsafe-assignment
    const { password: _ignoredPassword, ...result } = userObject;

    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return result;
  }

  async login(
    email: string,
    password: string,
  ): Promise<{ access_token: string; user: unknown }> {
    const user = await this.validateUser(email, password);

    const payload = {
      sub: (user as { _id: string })._id,
      email: (user as { email: string }).email,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      access_token: accessToken,
      user,
    };
  }

  async register(
    email: string,
    password: string,
    name?: string,
    role: UserRole = UserRole.USER,
  ): Promise<{ access_token: string; user: unknown }> {
    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      throw new UnauthorizedException('Bu email ile kullanıcı zaten kayıtlı');
    }

    const created = await this.usersService.createUser(
      email,
      password,
      name,
      role,
    );
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const createdObject = created.toObject();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars,@typescript-eslint/no-unsafe-assignment
    const { password: _ignoredPassword, ...user } = createdObject;

    const payload = {
      sub: (user as { _id: string })._id,
      email: (user as { email: string }).email,
      role: (user as { role?: string }).role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      access_token: accessToken,
      user,
    };
  }
}
