export interface IValuationReportFilters {
  customerId: number;
  fromDate: string;
  toDate: string;
  customerSiteId?: number | null;
  customerAreaId?: number | null;
}

export interface IValuationReportArea {
  id: number;
  name: string;
  isActive: boolean;
}

/** Sede del cliente con sus áreas (incluye inactivas). */
export interface IValuationReportSite {
  id: number;
  name: string;
  isActive: boolean;
  areas: IValuationReportArea[];
}

export interface IValuationReportGuideRow {
  id: number;
  guideNumber: string;
  physicalGuideNumber: string | null;
  customerSiteName: string | null;
  customerAreaName: string | null;
  pickupDate: string;
  status: string;
  totalAmount: number;
  hasPhysicalGuidePhoto: boolean;
}

export interface IValuationReportServiceColumn {
  serviceItemId: number;
  serviceName: string;
  isPricedByWeight: boolean;
}

/** Una fila por guía. */
export interface IValuationReportPivotRow {
  date: string;
  physicalGuideNumber: string | null;
  customerSiteName: string | null;
  customerAreaName: string | null;
  /**
   * Indexado por serviceItemId (las claves llegan como string por ser JSON, se accede
   * igual con numero). Si un servicio no tuvo movimiento en esa fecha, la clave no viene
   * en el diccionario -> tratar como undefined/0.
   */
  quantitiesByServiceItemId: Record<number, number | undefined>;
  rowTotal: number;
}

export interface IValuationReportPivot {
  services: IValuationReportServiceColumn[];
  rows: IValuationReportPivotRow[];
  columnTotals: Record<number, number | undefined>;
  grandTotal: number;
  /** Precio de tarifa por serviceItemId (null = servicio sin precio). */
  columnUnitPrices: Record<number, number | null | undefined>;
  /** Cantidad total x precio, por serviceItemId. */
  columnAmounts: Record<number, number | undefined>;
  /** Suma de importes (subtotal sin IGV). */
  grandAmount: number;
  /** Tasa de IGV (p. ej. 0.18). */
  igvRate?: number;
  /** IGV = grandAmount × igvRate. */
  igvAmount?: number;
  /** Total = grandAmount + igvAmount. */
  totalWithIgv?: number;
}

export interface IValuationReportResponse {
  customerName: string;
  guides: IValuationReportGuideRow[];
  pivot: IValuationReportPivot;
  photoCount: number;
}
