import { HttpStatus } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserResponse } from '../users/dto/user.response';
import { ForgetPasswordDTO } from './dtos/forget-password.dto';
import { AuthService } from './auth.service';

jest.mock('bcrypt');
const hash = jest.mocked<(value: string, rounds: number) => Promise<string>>(
  bcrypt.hash,
);
const compare = jest.mocked<(value: string, hash: string) => Promise<boolean>>(
  bcrypt.compare,
);

describe('AuthService', () => {
  const users = { findOne: jest.fn(), update: jest.fn(), save: jest.fn() };
  const resets = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };
  const email = {
    sendPasswordReset: jest.fn<Promise<void>, [ForgetPasswordDTO]>(),
  };
  const jwt = { sign: jest.fn(), verify: jest.fn() };
  const service = new AuthService(
    users as unknown as ConstructorParameters<typeof AuthService>[0],
    resets as unknown as ConstructorParameters<typeof AuthService>[1],
    email as unknown as ConstructorParameters<typeof AuthService>[2],
    jwt as unknown as ConstructorParameters<typeof AuthService>[3],
  );

  beforeEach(() => jest.resetAllMocks());

  const user = {
    id: 'user-id',
    email: 'maria@example.test',
    passwordHash: 'password-hash',
    refreshToken: 'refresh-hash',
  };
  const tokens = { accessToken: 'access-token', refreshToken: 'refresh-token' };
  const resetBody = {
    tokenId: 'token-id',
    token: 'reset-token',
    newPassword: 'new-password',
  };

  function mockTokenSigning() {
    jwt.sign
      .mockReturnValueOnce(tokens.accessToken)
      .mockReturnValueOnce(tokens.refreshToken);
    hash.mockResolvedValue('new-refresh-hash');
  }

  it('returns the user without credentials when the password matches', async () => {
    users.findOne.mockResolvedValue(user);
    compare.mockResolvedValue(true);

    const result = await service.validadeUser(user.email, 'password');
    expect(result).toMatchObject({ id: user.id, email: user.email });
    expect(result).not.toHaveProperty('passwordHash');
    expect(compare).toHaveBeenCalledWith('password', user.passwordHash);
  });

  it('rejects an incorrect password', async () => {
    users.findOne.mockResolvedValue(user);
    compare.mockResolvedValue(false);

    await expect(
      service.validadeUser(user.email, 'wrong-password'),
    ).rejects.toMatchObject({ status: HttpStatus.UNAUTHORIZED });
  });

  it.each([
    ['', 'password'],
    [user.email, ''],
  ])('requires both credentials (%j, %j)', async (emailAddress, password) => {
    await expect(
      service.validadeUser(emailAddress, password),
    ).rejects.toMatchObject({ status: HttpStatus.BAD_REQUEST });
    expect(users.findOne).not.toHaveBeenCalled();
  });

  it('issues tokens at login and stores the refresh token hash', async () => {
    mockTokenSigning();
    const response = Object.assign(new UserResponse(), {
      id: user.id,
      email: user.email,
    });

    await expect(service.login(response)).resolves.toEqual(tokens);
    expect(hash).toHaveBeenCalledWith(tokens.refreshToken, 10);
    expect(users.update).toHaveBeenCalledWith(user.id, {
      refreshToken: 'new-refresh-hash',
    });
  });

  it('rotates tokens when the refresh token matches', async () => {
    jwt.verify.mockReturnValue({ id: user.id });
    users.findOne.mockResolvedValue(user);
    compare.mockResolvedValue(true);
    mockTokenSigning();

    await expect(service.refreshToken(tokens)).resolves.toEqual(tokens);
    expect(compare).toHaveBeenCalledWith(
      tokens.refreshToken,
      user.refreshToken,
    );
    expect(users.update).toHaveBeenCalledWith(user.id, {
      refreshToken: 'new-refresh-hash',
    });
  });

  it('rejects a refresh token that fails verification', async () => {
    jwt.verify.mockImplementation(() => {
      throw new Error('invalid token');
    });

    await expect(service.refreshToken(tokens)).rejects.toMatchObject({
      status: HttpStatus.UNAUTHORIZED,
    });
    expect(users.findOne).not.toHaveBeenCalled();
    expect(jwt.sign).not.toHaveBeenCalled();
  });

  it('changes the password after checking the current one', async () => {
    users.findOne.mockResolvedValue({ ...user });
    compare.mockResolvedValue(true);
    hash.mockResolvedValue('new-password-hash');

    await service.changePassword(user.id, {
      currentPassword: 'password',
      newPassword: resetBody.newPassword,
    });
    expect(compare).toHaveBeenCalledWith('password', user.passwordHash);
    expect(users.save).toHaveBeenCalledWith({
      ...user,
      passwordHash: 'new-password-hash',
    });
  });

  it('rejects a password change when the current password is wrong', async () => {
    users.findOne.mockResolvedValue(user);
    compare.mockResolvedValue(false);

    await expect(
      service.changePassword(user.id, {
        currentPassword: 'wrong',
        newPassword: resetBody.newPassword,
      }),
    ).rejects.toMatchObject({ status: HttpStatus.BAD_REQUEST });
    expect(users.save).not.toHaveBeenCalled();
  });

  it('stores a hashed reset token and emails the matching token ID', async () => {
    users.findOne.mockResolvedValue(user);
    hash.mockResolvedValue('reset-hash');
    const reset = { id: 'reset-id' };
    resets.create.mockReturnValue(reset);
    resets.save.mockResolvedValue(reset);

    await service.forgetPassword(user.email);
    const sent = email.sendPasswordReset.mock.calls[0][0];
    expect(sent.email).toBe(user.email);
    expect(hash).toHaveBeenCalledWith(sent.token, 10);
    expect(resets.create).toHaveBeenCalledWith(
      expect.objectContaining({
        user,
        tokenId: sent.tokenId,
        resetPasswordTokenHash: 'reset-hash',
        expiresAt: expect.any(Date) as Date,
      }),
    );
    expect(resets.save).toHaveBeenCalledWith(reset);
  });

  it('skips reset email for an unknown address', async () => {
    users.findOne.mockResolvedValue(null);

    await service.forgetPassword(user.email);
    expect(resets.save).not.toHaveBeenCalled();
    expect(email.sendPasswordReset).not.toHaveBeenCalled();
  });

  it('updates the password and removes the reset token after use', async () => {
    users.findOne.mockResolvedValue(user);
    resets.findOne.mockResolvedValue({
      userId: user.id,
      expiresAt: new Date(Date.now() + 60_000),
      resetPasswordTokenHash: 'reset-hash',
    });
    compare.mockResolvedValue(true);
    hash.mockResolvedValue('new-password-hash');

    await service.resetPassword(resetBody);
    expect(compare).toHaveBeenCalledWith(resetBody.token, 'reset-hash');
    expect(users.update).toHaveBeenCalledWith(user.id, {
      passwordHash: 'new-password-hash',
    });
    expect(resets.delete).toHaveBeenCalledWith({ user: { id: user.id } });
  });

  it('rejects an expired reset token without changing the password', async () => {
    users.findOne.mockResolvedValue(user);
    resets.findOne.mockResolvedValue({
      userId: user.id,
      expiresAt: new Date(0),
    });

    await expect(service.resetPassword(resetBody)).rejects.toMatchObject({
      status: HttpStatus.UNAUTHORIZED,
    });
    expect(compare).not.toHaveBeenCalled();
    expect(users.update).not.toHaveBeenCalled();
  });
});
