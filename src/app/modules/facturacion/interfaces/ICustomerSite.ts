/** Área de una sede de cliente empresa. */
export interface ICustomerArea {
  id: number;
  name: string;
  isActive: boolean;
}

/** Sede de cliente empresa con sus áreas (GET /api/customer-sites?customerId=). */
export interface ICustomerSite {
  id: number;
  name: string;
  address: string | null;
  isActive: boolean;
  areas: ICustomerArea[];
}

export interface ICreateCustomerSiteRequest {
  customerId: number;
  name: string;
  address: string | null;
}

export interface IUpdateCustomerSiteRequest {
  name: string;
  address: string | null;
  isActive: boolean;
}

export interface ICreateCustomerAreaRequest {
  name: string;
}

export interface IUpdateCustomerAreaRequest {
  name: string;
  isActive: boolean;
}
