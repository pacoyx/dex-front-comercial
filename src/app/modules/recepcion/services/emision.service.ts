import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { IListaCategorias } from '../interfaces/IListaCategorias';
import { IListaItemsBusqueda } from '../interfaces/IListaItemsBusqueda';
import { ResponseIClienteBusqueda } from '../components/dialog-cliente/dialog-cliente.component';
import { IClienteCreate } from '../interfaces/IClienteCreate';
import { ICliente, IUpdatePhoneRequest } from '../interfaces/ICliente';
import { INumeracionDoc } from '../interfaces/INumeracionDoc';
import { ICreateGuiaWorkResponse, ICreateGuideWork } from '../interfaces/ICreateGuideWork';
import { IResponseGeneric } from '../interfaces/IResponseGeneric';
import { IGuiaRetiro } from '../interfaces/IDetalleGuiaRetiro';
import { IReqGuiaInfoPay } from '../interfaces/IReqGuiaInfoPay';
import { ICreateAlertaRequest, ICreateAlertaResponse, IListarAlertasResponse } from '../interfaces/IAlertas';
import { IDevolucionPrendaRequest, IRecogerItemRequest } from '../interfaces/IDevoluciones';
import { IActualizarGastoRequest, ICreateGastoRequest, ICreateGastoResponse, IListaGastosPorUserResponse } from '../interfaces/IGastos';
import { IAperturaCajaRequest, ICashBoxDetailResponseDto, ICerrarCajaRequest, IDetalleCajaRequest, IDetalleCajaRequestOtherIn, IListarCajaPorUsuarioResponse, IReqSpliPayCash } from '../interfaces/ICajaVentas';
import { IIdsPesoLavadoResponse, IResponseServiceQuickAccess } from '../interfaces/IProdServices';
import { IReimprimirGuiaRequest } from '../interfaces/IReimprimirGuiaRequest';
import { ICustomerGarmentHistory } from '../interfaces/ICustomerGarmentHistory';
import { IAddWorkGuideItemRequest, IAddWorkGuideItemResponse, IAdjustWorkGuideItemQuantityRequest, IAdjustWorkGuideItemQuantityResponse } from '../interfaces/IWorkGuideItemAdjust';
import { IPrinterConnectionStatus } from '../interfaces/IPrinterConnectionStatus';


@Injectable({
  providedIn: 'root'
})
export class EmisionService {

  private apiUrl = environment.apiUrlBase;

  constructor(private http: HttpClient) { }

  private handleError(error: HttpErrorResponse): Observable<never> {

    if (error.error instanceof ErrorEvent) {
      // Error del lado del cliente
      console.error('An error occurred:', error.error.message);
    } else {
      // Error del lado del servidor
      console.error(`Backend returned code ${error.status}, body was: ${error.error}`);
    }
    return throwError(error);
  }

  obtenerNumeracion(branchId: number, typeDoc: string, serieDoc: string): Observable<IResponseGeneric<INumeracionDoc>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const params = { branchId: branchId.toString(), typeDoc, serieDoc };
    return this.http.get<IResponseGeneric<INumeracionDoc>>(this.apiUrl + environment.EPObtenerNumeracion, { headers, params });
  }

  listarCategoriasSevicios(): Observable<IListaCategorias[]> {
    // const body = { username, password };
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.http.get<IListaCategorias[]>(this.apiUrl + environment.EPListarCategoriasServicios, { headers });
  }

  listarSeviciosXCategorias(idcat: number): Observable<IListaItemsBusqueda[]> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPListarServiciosPorCat}/${idcat}`;
    return this.http.get<IListaItemsBusqueda[]>(url, { headers });
  }

  filtrarClientesPorPatron(patron: string): Observable<ResponseIClienteBusqueda> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPFiltrarClientesPorPatron}/${patron}`;
    return this.http.get<ResponseIClienteBusqueda>(url, { headers });
  }

  registrarCliente(cliente: IClienteCreate): Observable<ICliente> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPRegistrarCliente}`;
    return this.http.post<ICliente>(url, cliente, { headers });
  }

  ActualizarTelefonoCliente(cliente: IUpdatePhoneRequest): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPActualizarClienteTelefono}/${cliente.id}`;
    return this.http.put<IResponseGeneric<string>>(url, cliente, { headers });
  }

  filtrarServiciosPorPatron(patron: string): Observable<IListaItemsBusqueda[]> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPFiltrarServiciosPorPatron}/${patron}`;
    return this.http.get<IListaItemsBusqueda[]>(url, { headers });
  }

  listarHistorialPrendasCliente(customerId: number, search?: string): Observable<IResponseGeneric<ICustomerGarmentHistory[]>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPCustomerGarmentHistory}/${customerId}`;
    const params: Record<string, string> = search ? { search } : {};
    return this.http.get<IResponseGeneric<ICustomerGarmentHistory[]>>(url, { headers, params });
  }

  eliminarHistorialPrenda(id: number): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPCustomerGarmentHistory}/${id}`;
    return this.http.delete<IResponseGeneric<string>>(url, { headers });
  }

  grabarGuiaTrabajo(guia: ICreateGuideWork): Observable<IResponseGeneric<ICreateGuiaWorkResponse>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPGrabarGuiaTrabajo}`;
    return this.http.post<IResponseGeneric<ICreateGuiaWorkResponse>>(url, guia, { headers });
  }

  ObtenerGuiaPorId(numGuia: number): Observable<IResponseGeneric<IGuiaRetiro>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPRetiroGuiaTrabajo}/${numGuia}`;
    return this.http.get<IResponseGeneric<IGuiaRetiro>>(url, { headers });
  }

  ObtenerGuiaPorDocumento(serieGuia: string, numGuia: string): Observable<IResponseGeneric<IGuiaRetiro>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPObtenerGuiaPorDocumento}/${serieGuia}/${numGuia}`;
    return this.http.get<IResponseGeneric<IGuiaRetiro>>(url, { headers });
  }

  ActualizarGuiaInfoPago(idGuia: number, guiaInfoPago: IReqGuiaInfoPay): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPActualizarGuiaInfoPago}/${idGuia}`;
    return this.http.put<IResponseGeneric<string>>(url, guiaInfoPago, { headers });
  }

  ActualizarEstadoRecojo(idGuia: number): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPActualizarEstadoRecojo}/${idGuia}`;
    return this.http.put<IResponseGeneric<string>>(url, {}, { headers });
  }

  AnularGuia(idGuia: number): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPAnularGuia}/${idGuia}`;
    return this.http.put<IResponseGeneric<string>>(url, {}, { headers });
  }

  GetPrinterConnectionStatus(branchId: number): Observable<IResponseGeneric<IPrinterConnectionStatus>> {
    const url = `${this.apiUrl}${environment.EPPrinterConnectionStatus}?branchId=${branchId}`;
    return this.http.get<IResponseGeneric<IPrinterConnectionStatus>>(url);
  }

  TestPrint(printerId: number): Observable<IResponseGeneric<any>> {
    const url = `${this.apiUrl}${environment.EPTestPrint}?printerId=${printerId}`;
    return this.http.post<IResponseGeneric<any>>(url, {});
  }

  ReimprimirGuia(idGuia: number, printCopy: number): Observable<IResponseGeneric<number>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPReimprimirGuia}/${idGuia}/reprint`;
    const body: IReimprimirGuiaRequest = { printCopy };
    return this.http.post<IResponseGeneric<number>>(url, body, { headers });
  }

  /**
   * Documento de la guia de trabajo (mismo formato que el ticket impreso + fotos de la guia anexas),
   * en PDF o como una sola imagen PNG. Devuelve el blob para que el componente lo descargue o lo comparta.
   * GET api/workGuideMain/{id}/pdf | api/workGuideMain/{id}/png
   */
  obtenerDocumentoGuia(idGuia: number, formato: 'pdf' | 'png' = 'pdf'): Observable<Blob> {
    const url = `${this.apiUrl}${environment.EPReimprimirGuia}/${idGuia}/${formato}`;
    return this.http.get(url, { responseType: 'blob' });
  }

  CrearAlerta(alerta: ICreateAlertaRequest): Observable<IResponseGeneric<ICreateAlertaResponse>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPCrearAlerta}`;
    return this.http.post<IResponseGeneric<ICreateAlertaResponse>>(url, alerta, { headers });
  }

  ListarAlertasPorGuiaId(idGuia: number): Observable<IResponseGeneric<IListarAlertasResponse>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPListarAlertas}/${idGuia}`;
    return this.http.get<IResponseGeneric<IListarAlertasResponse>>(url, { headers });
  }

  DevolverPrendas(idItem: number, req: IDevolucionPrendaRequest): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPDevolverPrendas}/${idItem}`;
    return this.http.put<IResponseGeneric<string>>(url, req, { headers });
  }

  RecogerPrenda(idItem: number, req: IRecogerItemRequest): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPRecogerItem}/${idItem}`;
    return this.http.put<IResponseGeneric<string>>(url, req, { headers });
  }



  ListarGastosPorIdUser(idUser: number): Observable<IResponseGeneric<IListaGastosPorUserResponse[]>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPListarGastosPorUsuario}/${idUser}`;
    return this.http.get<IResponseGeneric<IListaGastosPorUserResponse[]>>(url, { headers });
  }

  ListarGastosPorFecha(fecha: string): Observable<IResponseGeneric<IListaGastosPorUserResponse[]>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPListarGastosPorFecha}/${fecha}`;
    return this.http.get<IResponseGeneric<IListaGastosPorUserResponse[]>>(url, { headers });
  }

  RegistrarGasto(gasto: ICreateGastoRequest): Observable<IResponseGeneric<ICreateGastoResponse>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPCrearGasto}`;
    return this.http.post<IResponseGeneric<ICreateGastoResponse>>(url, gasto, { headers });
  }

  ActualizarGasto(idGasto: number, gasto: IActualizarGastoRequest): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPActualizarGasto}/${idGasto}`;
    return this.http.put<IResponseGeneric<string>>(url, gasto, { headers });
  }

  EliminarGasto(idGasto: number): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPEliminarGasto}/${idGasto}`;
    return this.http.delete<IResponseGeneric<string>>(url, { headers });
  }

  AperturarCaja(caja: IAperturaCajaRequest): Observable<IResponseGeneric<number>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPAperturaCaja}`;
    return this.http.post<IResponseGeneric<number>>(url, caja, { headers });
  }




  RegistrarMovimientosCaja(ItemCaja: IDetalleCajaRequest): Observable<IResponseGeneric<number>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPRegistrarMovimientosCaja}`;
    return this.http.post<IResponseGeneric<number>>(url, ItemCaja, { headers });
  }

  RegistrarMovimientosCajaOtrosIngresos(ItemCaja: IDetalleCajaRequestOtherIn): Observable<IResponseGeneric<number>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPRegistrarMovimientosCajaOtros}`;
    return this.http.post<IResponseGeneric<number>>(url, ItemCaja, { headers });
  }





  CerrarCaja(caja: ICerrarCajaRequest): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPCerrarCaja}/${caja.id}`;
    return this.http.put<IResponseGeneric<string>>(url, caja, { headers });
  }

  ListarCajaPorIdUser(idUser: number): Observable<IResponseGeneric<IListarCajaPorUsuarioResponse>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPListarCajaPorUsuario}/${idUser}`;
    return this.http.get<IResponseGeneric<IListarCajaPorUsuarioResponse>>(url, { headers })
      .pipe(
        catchError(this.handleError)
      );
  }

  ListarCajaDetallesPorUser(idUser: number): Observable<IResponseGeneric<ICashBoxDetailResponseDto[]>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPListarCajaDetallePorUsuario}/${idUser}`;
    return this.http.get<IResponseGeneric<ICashBoxDetailResponseDto[]>>(url, { headers });
  }

  EliminarItemCajaDetalle(idDet: number): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPEliminarCajaDetalle}/${idDet}`;
    return this.http.delete<IResponseGeneric<string>>(url, { headers });
  }

  ObtenerIdsPesoLavado(): Observable<IResponseGeneric<IIdsPesoLavadoResponse>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPObtenerIdsPesoLavado}`;
    return this.http.get<IResponseGeneric<IIdsPesoLavadoResponse>>(url, { headers });
  }

  DividirPago(item: IReqSpliPayCash) {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPDividirPago}`;
    return this.http.post<IResponseGeneric<number>>(url, item, { headers });
  }

  ListarServiciosAccesoRapido() {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPListarServiciosAccesoRapido}`;
    return this.http.get<IResponseGeneric<IResponseServiceQuickAccess[]>>(url, { headers });
  }

  agregarItemGuia(workGuideMainId: number, req: IAddWorkGuideItemRequest): Observable<IResponseGeneric<IAddWorkGuideItemResponse>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPAgregarItemGuia}/${workGuideMainId}/items`;
    return this.http.post<IResponseGeneric<IAddWorkGuideItemResponse>>(url, req, { headers });
  }

  ajustarCantidadItemGuia(workGuideDetailId: number, req: IAdjustWorkGuideItemQuantityRequest): Observable<IResponseGeneric<IAdjustWorkGuideItemQuantityResponse>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPAjustarCantidadItemGuia}/${workGuideDetailId}/quantity`;
    return this.http.put<IResponseGeneric<IAdjustWorkGuideItemQuantityResponse>>(url, req, { headers });
  }

  anularItemGuia(workGuideDetailId: number): Observable<IResponseGeneric<string>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const url = `${this.apiUrl}${environment.EPAnularItemGuia}/${workGuideDetailId}`;
    return this.http.put<IResponseGeneric<string>>(url, {}, { headers });
  }

}
