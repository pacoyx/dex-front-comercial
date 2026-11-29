import { Component, inject, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LoadingComponent } from '../../../../../../../core/components/loading/loading.component';
import { NotificationsSystemService } from '../../../../../../../core/services/notifications-system.service';
import { DialogQuestionComponent } from '../../../../../../recepcion/components/dialog-question/dialog-question.component';
import { CustomerPortalService } from '../../../../../services/customer-portal.service';
import { CustomerUserStatus, ICustomerUserAdmin, IPortalStatus } from '../../../../../interfaces/IPortal';
import { extractErrorMessage } from '../../../../../shared/http-error.util';
import { DialogHabilitarPortalComponent } from './components/dialog-habilitar-portal/dialog-habilitar-portal.component';
import { DialogActivationLinkComponent } from './components/dialog-activation-link/dialog-activation-link.component';
import { DialogResetPasswordUsuarioComponent } from './components/dialog-reset-password-usuario/dialog-reset-password-usuario.component';

const ESTADO_USUARIO_CLASE: Record<CustomerUserStatus, string> = {
  'Activo': 'status-chip--activo',
  'Pendiente': 'status-chip--pendiente',
  'Desactivado': 'status-chip--desactivado',
};

@Component({
  selector: 'app-portal-cliente-tab',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatMenuModule, MatTableModule, MatTooltipModule, DatePipe, LoadingComponent],
  templateUrl: './portal-cliente-tab.component.html',
  styleUrl: './portal-cliente-tab.component.css'
})
export class PortalClienteTabComponent implements OnInit, OnChanges {

  @Input({ required: true }) customerId!: number;

  private customerPortalService = inject(CustomerPortalService);
  private notificationService = inject(NotificationsSystemService);
  private dialog = inject(MatDialog);

  estado: IPortalStatus | null = null;
  loading = false;

  usuarios: ICustomerUserAdmin[] = [];
  loadingUsuarios = false;
  procesandoUsuarioId: number | null = null;
  usuarioColumns: string[] = ['fullName', 'email', 'roleName', 'status', 'lastLoginAt', 'acciones'];

  ngOnInit(): void {
    this.cargarEstado();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['customerId'] && !changes['customerId'].firstChange) {
      this.cargarEstado();
    }
  }

  /**
   * Carga los totales del portal y, si está habilitado, la tabla de usuarios.
   * En modo silencioso no reemplaza la vista por el spinner (se usa al recargar tras una acción).
   */
  cargarEstado(silencioso = false): void {
    if (!this.customerId) return;
    if (!silencioso) {
      this.loading = true;
    }
    this.customerPortalService.obtenerEstado(this.customerId).subscribe({
      next: (resp) => {
        this.estado = resp.data;
        this.loading = false;
        if (this.estado?.portalEnabled) {
          this.cargarUsuarios();
        } else {
          this.usuarios = [];
        }
      },
      error: (err) => {
        this.loading = false;
        this.notificationService.showError(extractErrorMessage(err, 'No se pudo obtener el estado del Portal Cliente.'));
      },
    });
  }

  cargarUsuarios(): void {
    this.loadingUsuarios = true;
    this.customerPortalService.buscarUsuariosPortal(this.customerId).subscribe({
      next: (resp) => {
        this.usuarios = resp.data ?? [];
        this.loadingUsuarios = false;
      },
      error: (err) => {
        this.loadingUsuarios = false;
        this.notificationService.showError(extractErrorMessage(err, 'No se pudo obtener los usuarios del portal.'));
      },
    });
  }

  claseEstado(status: CustomerUserStatus): string {
    return ESTADO_USUARIO_CLASE[status] ?? 'status-chip--desactivado';
  }

  habilitarPortal(): void {
    const dialogRef = this.dialog.open(DialogHabilitarPortalComponent, {
      width: '480px',
      data: { customerId: this.customerId },
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.cargarEstado();
        this.dialog.open(DialogActivationLinkComponent, {
          width: '480px',
          data: { title: 'Portal Habilitado', activationUrl: result.activationUrl },
        });
      }
    });
  }

  regenerarLink(): void {
    const dialogRef = this.dialog.open(DialogQuestionComponent, {
      width: '400px',
      data: {
        title: 'Regenerar Link de Activación',
        message: '¿Está seguro de regenerar el link de activación? El link anterior dejará de ser válido.',
        msgButton: 'Regenerar',
      },
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result === 'OK') {
        this.customerPortalService.regenerarLink(this.customerId).subscribe({
          next: (resp) => {
            this.dialog.open(DialogActivationLinkComponent, {
              width: '480px',
              data: { title: 'Nuevo Link de Activación', activationUrl: resp.data.activationUrl },
            });
          },
          error: (err) => this.notificationService.showError(extractErrorMessage(err, 'No se pudo regenerar el link de activación.')),
        });
      }
    });
  }

  resetearPasswordUsuario(usuario?: ICustomerUserAdmin): void {
    const dialogRef = this.dialog.open(DialogResetPasswordUsuarioComponent, {
      width: '480px',
      data: { customerId: this.customerId, usuario },
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.cargarEstado(true);
      }
    });
  }

  reenviarActivacion(usuario: ICustomerUserAdmin): void {
    const dialogRef = this.dialog.open(DialogQuestionComponent, {
      width: '400px',
      data: {
        title: 'Reenviar Activación',
        message: `¿Reenviar el enlace de activación a ${usuario.fullName} (${usuario.email})? El enlace anterior dejará de ser válido.`,
        msgButton: 'Reenviar',
      },
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result !== 'OK') return;
      this.procesandoUsuarioId = usuario.id;
      this.customerPortalService.reenviarActivacionUsuario(usuario.id).subscribe({
        next: (resp) => {
          this.procesandoUsuarioId = null;
          if (resp.data.emailSent) {
            this.notificationService.showSuccess(resp.message || 'Enlace de activación reenviado.');
          } else {
            this.notificationService.showError(resp.message || 'No se pudo enviar el correo; comparta el enlace manualmente.');
          }
          this.dialog.open(DialogActivationLinkComponent, {
            width: '480px',
            data: {
              title: 'Nuevo Link de Activación',
              activationUrl: resp.data.activationUrl,
              hint: `Enlace de activación de ${usuario.fullName}. Puedes copiarlo y compartirlo por otro canal si el correo no llega.`,
            },
          });
          this.cargarEstado(true);
        },
        error: (err) => {
          this.procesandoUsuarioId = null;
          this.notificationService.showError(extractErrorMessage(err, 'No se pudo reenviar la activación.'));
        },
      });
    });
  }

  enviarCorreoRestablecimiento(usuario: ICustomerUserAdmin): void {
    const dialogRef = this.dialog.open(DialogQuestionComponent, {
      width: '400px',
      data: {
        title: 'Enviar Correo de Restablecimiento',
        message: `¿Enviar a ${usuario.email} un correo para que ${usuario.fullName} restablezca su contraseña?`,
        msgButton: 'Enviar',
      },
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result !== 'OK') return;
      this.procesandoUsuarioId = usuario.id;
      this.customerPortalService.enviarCorreoRestablecimiento(usuario.id).subscribe({
        next: (resp) => {
          this.procesandoUsuarioId = null;
          this.notificationService.showSuccess(resp.message || 'Correo de restablecimiento enviado.');
          this.cargarEstado(true);
        },
        error: (err) => {
          this.procesandoUsuarioId = null;
          this.notificationService.showError(extractErrorMessage(err, 'No se pudo enviar el correo de restablecimiento.'));
        },
      });
    });
  }

  cambiarEstadoUsuario(usuario: ICustomerUserAdmin, activar: boolean): void {
    const dialogRef = this.dialog.open(DialogQuestionComponent, {
      width: '400px',
      data: {
        title: activar ? 'Activar Usuario' : 'Desactivar Usuario',
        message: activar
          ? `¿Activar nuevamente a ${usuario.fullName}? Podrá volver a ingresar al Portal Cliente.`
          : `¿Desactivar a ${usuario.fullName}? Se cerrará su sesión y no podrá ingresar al Portal Cliente.`,
        msgButton: activar ? 'Activar' : 'Desactivar',
      },
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result !== 'OK') return;
      this.procesandoUsuarioId = usuario.id;
      const request$ = activar
        ? this.customerPortalService.activarUsuario(usuario.id)
        : this.customerPortalService.desactivarUsuario(usuario.id);

      request$.subscribe({
        next: (resp) => {
          this.procesandoUsuarioId = null;
          this.notificationService.showSuccess(resp.message || (activar ? 'Usuario activado.' : 'Usuario desactivado.'));
          this.cargarEstado(true);
        },
        error: (err) => {
          this.procesandoUsuarioId = null;
          this.notificationService.showError(extractErrorMessage(err, activar ? 'No se pudo activar el usuario.' : 'No se pudo desactivar el usuario.'));
        },
      });
    });
  }

}
