import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { hash } from 'bcrypt';
import { randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { Role } from '../src/modules/roles/entities/role.entity';
import { User } from '../src/modules/users/entities/user.entity';

export const missingId = '00000000-0000-4000-8000-000000000000';
export const password = 'example-password';

export function userDetails() {
  return {
    firstName: 'Maria',
    lastName: 'Silva',
    email: `${randomUUID()}@example.test`,
    cpf: randomInt(10 ** 11)
      .toString()
      .padStart(11, '0'),
  };
}

export function useE2eApp() {
  let app: INestApplication<App> | undefined;

  beforeAll(async () => {
    if (!/^istore_e2e_[a-f0-9]{16}$/.test(process.env.DB_NAME ?? '')) {
      throw new Error('Run e2e tests with the temporary database setup.');
    }

    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  function application() {
    if (!app) throw new Error('Nest has not been initialized.');
    return app;
  }

  function database() {
    return application().get(DataSource);
  }

  async function createUser(roleName = 'admin') {
    const role = await database()
      .getRepository(Role)
      .findOneByOrFail({ name: roleName });
    return database()
      .getRepository(User)
      .save({
        ...userDetails(),
        passwordHash: await hash(password, 4),
        role,
      });
  }

  async function tokenForRole(roleName: string) {
    const user = await createUser(roleName);
    return application()
      .get(JwtService)
      .sign(
        { id: user.id, email: user.email, role: user.role.name },
        { secret: process.env.JWT_ACCESS, expiresIn: '15m' },
      );
  }

  return {
    http: () => request(application().getHttpServer()),
    database,
    createUser,
    adminToken: () => tokenForRole('admin'),
    tokenForRole,
  };
}
