export interface IEnablePortalRequest {
  fullName: string;
  email: string;
}

export interface IEnablePortalResponse {
  customerId: number;
  customerName: string;
  portalEnabled: boolean;
  activationUrl: string;
}

export interface IPortalStatus {
  portalEnabled: boolean;
  totalUsers: number;
  activeUsers: number;
  administratorExists: boolean;
}

export interface IGenerateActivationLinkResponse {
  activationUrl: string;
}

export type PortalCustomerAdminStatus = 'Sin Portal' | 'Nunca Ingresó' | 'Activo' | string;

export interface IPortalCustomerAdminItem {
  customerId: number;
  customerName: string;
  portalEnabled: boolean;
  totalUsers: number;
  activeUsers: number;
  lastLogin: string | null;
  status: PortalCustomerAdminStatus;
}

export interface ICustomerUserAdmin {
  id: number;
  fullName: string;
  email: string;
  userName: string;
  customerId: number;
  customerName: string;
  roleName: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  /** Estado calculado en backend: Activo | Pendiente (nunca activó su cuenta) | Desactivado. */
  status: CustomerUserStatus;
}

export type CustomerUserStatus = 'Activo' | 'Pendiente' | 'Desactivado';

export interface IResetCustomerUserPasswordResponse {
  id: number;
  userName: string;
  email: string;
  customerId: number;
  customerName: string;
}

export interface IResendCustomerUserActivationResponse {
  id: number;
  userName: string;
  email: string;
  activationUrl: string;
  emailSent: boolean;
}

export interface ISendCustomerUserPasswordResetResponse {
  id: number;
  userName: string;
  email: string;
}

export interface ISetCustomerUserActiveResponse {
  id: number;
  userName: string;
  isActive: boolean;
  status: CustomerUserStatus;
}
