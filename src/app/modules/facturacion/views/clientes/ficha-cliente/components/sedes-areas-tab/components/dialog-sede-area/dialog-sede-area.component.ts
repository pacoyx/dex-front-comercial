import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { Observable } from 'rxjs';
import { LoadingComponent } from '../../../../../../../../../core/components/loading/loading.component';
import { NotificationsSystemService } from '../../../../../../../../../core/services/notifications-system.service';
import { CustomerSitesService } from '../../../../../../../services/customer-sites.service';
import { ICustomerArea, ICustomerSite } from '../../../../../../../interfaces/ICustomerSite';
import { extractErrorMessage, extractValidationErrors } from '../../../../../../../shared/http-error.util';

export interface IDialogSedeAreaData {
  tipo: 'sede' | 'area';
  customerId: number;
  /** Sede a editar (tipo 'sede'); null = nueva sede. */
  sede?: ICustomerSite | null;
  /** Sede dueña del área (tipo 'area', requerido al crear). */
  siteId?: number;
  /** Área a editar (tipo 'area'); null = nueva área. */
  area?: ICustomerArea | null;
}

@Component({
  selector: 'app-dialog-sede-area',
  standalone: true,
  imports: [
    ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatDialogActions, MatDialogTitle, MatDialogContent,
    LoadingComponent, MatIconModule, MatButtonModule,
  ],
  templateUrl: './dialog-sede-area.component.html',
  styleUrl: './dialog-sede-area.component.css'
})
export class DialogSedeAreaComponent {

  readonly data = inject<IDialogSedeAreaData>(MAT_DIALOG_DATA);
  private customerSitesService = inject(CustomerSitesService);
  private notificationService = inject(NotificationsSystemService);
  private dialogRef = inject(MatDialogRef<DialogSedeAreaComponent>);
  private fb = inject(FormBuilder);

  readonly esSede = this.data.tipo === 'sede';
  readonly esNuevo = this.esSede ? !this.data.sede : !this.data.area;
  readonly titulo = this.esSede
    ? (this.esNuevo ? 'Nueva Sede' : 'Editar Sede')
    : (this.esNuevo ? 'Agregar Área' : 'Editar Área');

  loadingSave = false;
  validationErrors: string[] = [];

  form: FormGroup = this.fb.group({
    name: [this.esSede ? (this.data.sede?.name ?? '') : (this.data.area?.name ?? ''), [Validators.required, Validators.maxLength(150)]],
    address: [this.data.sede?.address ?? '', Validators.maxLength(300)],
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notificationService.showError('Debe completar los campos obligatorios.');
      return;
    }

    const name = (this.form.value.name as string).trim();
    const address = ((this.form.value.address as string) ?? '').trim() || null;

    let request$: Observable<unknown>;
    if (this.esSede) {
      request$ = this.esNuevo
        ? this.customerSitesService.crearSede({ customerId: this.data.customerId, name, address })
        : this.customerSitesService.actualizarSede(this.data.sede!.id, { name, address, isActive: this.data.sede!.isActive });
    } else {
      request$ = this.esNuevo
        ? this.customerSitesService.crearArea(this.data.siteId!, { name })
        : this.customerSitesService.actualizarArea(this.data.area!.id, { name, isActive: this.data.area!.isActive });
    }

    this.validationErrors = [];
    this.loadingSave = true;
    request$.subscribe({
      next: () => {
        this.loadingSave = false;
        const entidad = this.esSede ? 'Sede' : 'Área';
        this.notificationService.showSuccess(`${entidad} ${this.esNuevo ? (this.esSede ? 'creada' : 'agregada') : 'actualizada'} correctamente.`);
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.loadingSave = false;
        const validation = extractValidationErrors(err);
        if (validation.length > 0) {
          this.validationErrors = validation;
        } else {
          this.notificationService.showError(extractErrorMessage(err, this.esSede ? 'No se pudo guardar la sede.' : 'No se pudo guardar el área.'));
        }
      }
    });
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }

}
