import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { IResponseGeneric } from '../interfaces/ICatalogos';
import {
  ICreateCustomerAreaRequest,
  ICreateCustomerSiteRequest,
  ICustomerArea,
  ICustomerSite,
  IUpdateCustomerAreaRequest,
  IUpdateCustomerSiteRequest,
} from '../interfaces/ICustomerSite';

@Injectable({
  providedIn: 'root'
})
export class CustomerSitesService {

  private apiUrl = environment.apiUrlBase;

  constructor(private http: HttpClient) { }

  listar(customerId: number): Observable<IResponseGeneric<ICustomerSite[]>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const params = new HttpParams().set('customerId', customerId);
    return this.http.get<IResponseGeneric<ICustomerSite[]>>(`${this.apiUrl}${environment.EPCustomerSites}`, { headers, params });
  }

  crearSede(req: ICreateCustomerSiteRequest): Observable<IResponseGeneric<ICustomerSite>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.http.post<IResponseGeneric<ICustomerSite>>(`${this.apiUrl}${environment.EPCustomerSites}`, req, { headers });
  }

  actualizarSede(id: number, req: IUpdateCustomerSiteRequest): Observable<IResponseGeneric<ICustomerSite>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.http.put<IResponseGeneric<ICustomerSite>>(`${this.apiUrl}${environment.EPCustomerSites}/${id}`, req, { headers });
  }

  crearArea(siteId: number, req: ICreateCustomerAreaRequest): Observable<IResponseGeneric<ICustomerArea>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.http.post<IResponseGeneric<ICustomerArea>>(`${this.apiUrl}${environment.EPCustomerSites}/${siteId}/areas`, req, { headers });
  }

  actualizarArea(areaId: number, req: IUpdateCustomerAreaRequest): Observable<IResponseGeneric<ICustomerArea>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.http.put<IResponseGeneric<ICustomerArea>>(`${this.apiUrl}${environment.EPCustomerSites}/areas/${areaId}`, req, { headers });
  }

}
