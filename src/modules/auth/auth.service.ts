import { prisma } from "../../lib/prisma.js";
import { ldapService, type LdapUser } from "./ldap.service.js";
import { tokenService, type DeviceInfo, type TokenPair } from "./token.service.js";

export interface AuthenticatedUser {
  username: string;
  matricul: string
  displayName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface LoginResult extends TokenPair {
  user: AuthenticatedUser;
  // Sera ajouté lors de l'implémentation de la gestion des tokens dans API-016.
}

// Transforme un utilisateur LDAP en utilisateur exposable par l'API.
function mapLdapUserToAuthenticatedUser(ldapUser: LdapUser): AuthenticatedUser {

  // TODO :
  // Ajouter / retirer des champs selon ce qu'on souhaite recevoir dans l'appli

  return {
    username: ldapUser.username,
    matricul: ldapUser.registrationNumber,
    displayName: ldapUser.displayName,
    firstName: ldapUser.firstName,
    lastName: ldapUser.lastName,
    email: ldapUser.email,
  };
}

async function syncAgent(user: AuthenticatedUser): Promise<void> {
  const agentData = {
    ldapLogin: user.username,
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
  };

  await prisma.agent.upsert({
    where: { matricul: user.matricul },
    create: { matricul: user.matricul, ...agentData },
    update: agentData,
  });
}

// Cette fonction orchestre l'authentification
async function login(username: string, password: string, device: DeviceInfo): Promise<LoginResult> {

  const ldapUser = await ldapService.authenticate(username, password);
  const user = mapLdapUserToAuthenticatedUser(ldapUser);

  await syncAgent(user);
  const tokens = await tokenService.createSession(user.matricul, device);

  return { user, ...tokens };
}

async function refresh(refreshToken: string): Promise<TokenPair> {
  return tokenService.rotateRefreshToken(refreshToken);
}

async function logout(refreshToken: string): Promise<void> {
  await tokenService.revokeSession(refreshToken);
}

async function updateDeviceKey(sessionId: number, deviceKey: string): Promise<void> {
  await tokenService.updateDeviceKey(sessionId, deviceKey);
}

async function verifyAuth(refreshToken: string) {
  await tokenService.verifyRefreshToken(refreshToken);
}

async function getCurrentAgent(matricul: string) {
  return prisma.agent.findUnique({
    where: { matricul: matricul },
    select: { matricul: true, ldapLogin: true, firstName: true, lastName: true },
  });
}

export const authService = {
  login,
  refresh,
  logout,
  updateDeviceKey,
  getCurrentAgent,
  verifyAuth,
};
