import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { LoadingComponent } from '../../../../core/components/loading/loading.component';
import { NotificationsSystemService } from '../../../../core/services/notifications-system.service';
import { CustomerPortalService } from '../../services/customer-portal.service';
import { IPortalCustomerAdminItem } from '../../interfaces/IPortal';
import { extractErrorMessage } from '../../shared/http-error.util';

const ESTADO_META: Record<string, { color: string }> = {
  'Sin portal': { color: '#757575' },
  'Nunca ingresó': { color: '#ef6c00' },
  'Activo': { color: '#2e7d32' },
};

@Component({
  selector: 'app-customer-portal-admin',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, MatCardModule, MatTableModule, MatTooltipModule, DatePipe, LoadingComponent],
  templateUrl: './customer-portal-admin.component.html',
  styleUrl: './customer-portal-admin.component.css'
})
export class CustomerPortalAdminComponent implements OnInit {

  private customerPortalService = inject(CustomerPortalService);
  private notificationService = inject(NotificationsSystemService);
  private router = inject(Router);

  clientes: IPortalCustomerAdminItem[] = [];
  loading = false;
  displayedColumns: string[] = ['customerName', 'portalEnabled', 'totalUsers', 'lastLogin', 'status', 'acciones'];

  ngOnInit(): void {
    this.cargar();
  }

  verPortalCliente(cliente: IPortalCustomerAdminItem): void {
    this.router.navigate(['/facturacion/clientes', cliente.customerId], { queryParams: { tab: 'portal' } });
  }

  cargar(): void {
    this.loading = true;
    this.customerPortalService.listarAdmin().subscribe({
      next: (resp) => {
        this.clientes = resp.data ?? [];
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.notificationService.showError(extractErrorMessage(err, 'No se pudo obtener el reporte de Portal Cliente.'));
      },
    });
  }

  colorEstado(status: string): string {
    return ESTADO_META[status]?.color ?? '#757575';
  }

}
