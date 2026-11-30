import { Component, inject, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LoadingComponent } from '../../../../../../../core/components/loading/loading.component';
import { NotificationsSystemService } from '../../../../../../../core/services/notifications-system.service';
import { CustomerSitesService } from '../../../../../services/customer-sites.service';
import { ICustomerArea, ICustomerSite } from '../../../../../interfaces/ICustomerSite';
import { extractErrorMessage } from '../../../../../shared/http-error.util';
import { DialogSedeAreaComponent, IDialogSedeAreaData } from './components/dialog-sede-area/dialog-sede-area.component';

@Component({
  selector: 'app-sedes-areas-tab',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatTooltipModule, LoadingComponent],
  templateUrl: './sedes-areas-tab.component.html',
  styleUrl: './sedes-areas-tab.component.css'
})
export class SedesAreasTabComponent implements OnInit, OnChanges {

  @Input({ required: true }) customerId!: number;

  private customerSitesService = inject(CustomerSitesService);
  private notificationService = inject(NotificationsSystemService);
  private dialog = inject(MatDialog);

  sedes: ICustomerSite[] = [];
  loading = false;
  /** Clave del elemento que se está activando/desactivando ('s-{id}' o 'a-{id}'). */
  procesandoKey: string | null = null;

  ngOnInit(): void {
    this.cargarSedes();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['customerId'] && !changes['customerId'].firstChange) {
      this.cargarSedes();
    }
  }

  /** En modo silencioso no reemplaza la vista por el spinner (se usa al recargar tras una acción). */
  cargarSedes(silencioso = false): void {
    if (!this.customerId) return;
    if (!silencioso) {
      this.loading = true;
    }
    this.customerSitesService.listar(this.customerId).subscribe({
      next: (resp) => {
        this.sedes = resp.data ?? [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.notificationService.showError(extractErrorMessage(err, 'No se pudo obtener las sedes del cliente.'));
      },
    });
  }

  nuevaSede(): void {
    this.abrirDialogo({ tipo: 'sede', customerId: this.customerId, sede: null });
  }

  editarSede(sede: ICustomerSite): void {
    this.abrirDialogo({ tipo: 'sede', customerId: this.customerId, sede });
  }

  agregarArea(sede: ICustomerSite): void {
    this.abrirDialogo({ tipo: 'area', customerId: this.customerId, siteId: sede.id, area: null });
  }

  editarArea(sede: ICustomerSite, area: ICustomerArea): void {
    this.abrirDialogo({ tipo: 'area', customerId: this.customerId, siteId: sede.id, area });
  }

  cambiarEstadoSede(sede: ICustomerSite): void {
    const activar = !sede.isActive;
    this.procesandoKey = `s-${sede.id}`;
    this.customerSitesService.actualizarSede(sede.id, { name: sede.name, address: sede.address, isActive: activar }).subscribe({
      next: () => {
        this.procesandoKey = null;
        this.notificationService.showSuccess(activar ? 'Sede activada.' : 'Sede desactivada.');
        this.cargarSedes(true);
      },
      error: (err) => {
        this.procesandoKey = null;
        this.notificationService.showError(extractErrorMessage(err, activar ? 'No se pudo activar la sede.' : 'No se pudo desactivar la sede.'));
      },
    });
  }

  cambiarEstadoArea(area: ICustomerArea): void {
    const activar = !area.isActive;
    this.procesandoKey = `a-${area.id}`;
    this.customerSitesService.actualizarArea(area.id, { name: area.name, isActive: activar }).subscribe({
      next: () => {
        this.procesandoKey = null;
        this.notificationService.showSuccess(activar ? 'Área activada.' : 'Área desactivada.');
        this.cargarSedes(true);
      },
      error: (err) => {
        this.procesandoKey = null;
        this.notificationService.showError(extractErrorMessage(err, activar ? 'No se pudo activar el área.' : 'No se pudo desactivar el área.'));
      },
    });
  }

  private abrirDialogo(data: IDialogSedeAreaData): void {
    const dialogRef = this.dialog.open(DialogSedeAreaComponent, { width: '460px', data });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.cargarSedes(true);
      }
    });
  }

}
