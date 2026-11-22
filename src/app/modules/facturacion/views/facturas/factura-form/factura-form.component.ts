import { Component, computed, inject, OnDestroy, OnInit, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AsyncPipe, DecimalPipe, NgFor, TitleCasePipe } from '@angular/common';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  Observable,
  of,
  switchMap,
} from 'rxjs';
import { CustomDateAdapter } from '../../../../../core/configGlobal/custom-date-adapter';
import { CUSTOM_DATE_FORMATS } from '../../../../../core/configGlobal/custom-date-formats';
import { NotificationsSystemService } from '../../../../../core/services/notifications-system.service';
import { CatalogosService } from '../../../services/catalogos.service';
import { InvoicesService } from '../../../services/invoices.service';
import { ClientesService } from '../../../services/clientes.service';
import {
  IBranchSales,
  IPaymentMethod,
  ITypeDocument,
} from '../../../interfaces/ICatalogos';
import { ICompanySearchResult } from '../../../interfaces/ICustomer';
import { IInvoiceCreateRequest } from '../../../interfaces/IInvoices';
import { extractErrorMessage } from '../../../shared/http-error.util';
import { PAYMENT_TYPE_OPTIONS } from '../../../shared/payment-type';
import { InvoiceDetailStoreService } from './invoice-detail-store.service';
import { TableDetalleFacturaComponent } from './components/table-detalle-factura/table-detalle-factura.component';
import { DialogAddItemFacturaComponent } from './components/dialog-add-item-factura/dialog-add-item-factura.component';

@Component({
  selector: 'app-factura-form',
  standalone: true,
  imports: [
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatAutocompleteModule,
    MatButtonModule,
    MatCardModule,
    FormsModule,
    ReactiveFormsModule,
    MatDatepickerModule,
    MatSelectModule,
    MatCheckboxModule,
    TableDetalleFacturaComponent,
    TitleCasePipe,
    DecimalPipe,
    AsyncPipe,
    NgFor,
  ],
  providers: [
    { provide: DateAdapter, useClass: CustomDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: CUSTOM_DATE_FORMATS },
  ],
  templateUrl: './factura-form.component.html',
  styleUrl: './factura-form.component.css',
})
export class FacturaFormComponent implements OnInit, OnDestroy {
  catalogosService = inject(CatalogosService);
  invoicesService = inject(InvoicesService);
  clientesService = inject(ClientesService);
  invoiceStoreService = inject(InvoiceDetailStoreService);
  dialog = inject(MatDialog);
  notificationService = inject(NotificationsSystemService);
  router = inject(Router);

  customerControl = new FormControl();
  filteredCustomers!: Observable<ICompanySearchResult[]>;

  branches: IBranchSales[] = [];
  documentTypes: ITypeDocument[] = [];
  paymentMethods: IPaymentMethod[] = [];
  typePaymentOptions = PAYMENT_TYPE_OPTIONS;

  frmInvoice: FormGroup;
  saved = false;
  guardando = false;

  // Misma tasa que InvoiceSettings.IgvRate del backend (solo para el resumen visual).
  private readonly IGV_RATE = 0.18;
  isIgvUnaffected!: Signal<boolean>;
  subTotalResumen = computed(() => this.invoiceStoreService.itemSumTotal());
  igvResumen = computed(() =>
    this.isIgvUnaffected()
      ? 0
      : Math.round(this.subTotalResumen() * this.IGV_RATE * 100) / 100,
  );
  totalResumen = computed(() => this.subTotalResumen() + this.igvResumen());

  constructor(private fb: FormBuilder) {
    this.frmInvoice = this.fb.group({
      customerId: [null, Validators.required],
      branchId: [null, Validators.required],
      documentTypeId: [null, Validators.required],
      serie: ['', Validators.required],
      numero: ['', Validators.required],
      issueDate: [new Date(), Validators.required],
      dueDate: [new Date(), Validators.required],
      currencyId: ['PEN', [Validators.required, Validators.maxLength(3)]],
      exchangeRate: [1.0, [Validators.required, Validators.min(0.000001)]],
      paymentMethod: [null, Validators.required],
      typePayment: ['contado', Validators.required],
      daysCredit: [0, Validators.required],
      notes: [''],
      isIgvUnaffected: [false],
    });

    const igvControl = this.frmInvoice.get('isIgvUnaffected')!;
    this.isIgvUnaffected = toSignal(
      igvControl.valueChanges.pipe(map((v) => !!v)),
      { initialValue: false },
    );

    this.customerControl.valueChanges.subscribe((value) => {
      this.frmInvoice
        .get('customerId')
        ?.setValue(typeof value === 'object' && value ? value.customerId : null);
    });

    this.frmInvoice.get('dueDate')?.valueChanges.subscribe(() => {
      this.actualizarFormaPagoPorVencimiento();
    });
  }

  private actualizarFormaPagoPorVencimiento(): void {
    const fechaEmision = this.frmInvoice.get('issueDate')?.value;
    const fechaVencimiento = this.frmInvoice.get('dueDate')?.value;

    if (!fechaEmision || !fechaVencimiento) {
      return;
    }

    const emision = new Date(fechaEmision);
    const vencimiento = new Date(fechaVencimiento);
    emision.setHours(0, 0, 0, 0);
    vencimiento.setHours(0, 0, 0, 0);

    if (vencimiento.getTime() < emision.getTime()) {
      this.notificationService.showError('La fecha de vencimiento no puede ser menor a la fecha de emisión.');
      setTimeout(() => {
        this.frmInvoice.get('dueDate')?.setValue(new Date(fechaEmision));
      });
      return;
    }

    if (emision.getTime() === vencimiento.getTime()) {
      this.frmInvoice.get('typePayment')?.setValue('contado');
      this.frmInvoice.get('daysCredit')?.setValue(0);
    } else {
      const diffDays = Math.round((vencimiento.getTime() - emision.getTime()) / (1000 * 60 * 60 * 24));
      this.frmInvoice.get('typePayment')?.setValue('credito');
      this.frmInvoice.get('daysCredit')?.setValue(diffDays);
    }
  }

  ngOnDestroy(): void {
    this.invoiceStoreService.resetState();
  }

  ngOnInit(): void {
    this.filteredCustomers = this.customerControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((value) => {
        if (!value || typeof value !== 'string' || value.trim().length < 3) {
          return of([]);
        }
        if (typeof value === 'object') {
          return of([value]);
        }
        const texto = value.trim();
        const esRuc = /^\d+$/.test(texto);
        return this.clientesService
          .buscarEmpresas(esRuc ? { ruc: texto } : { businessName: texto })
          .pipe(
            map((response) => response?.data ?? []),
            catchError((err) => {
              this.notificationService.showError(
                extractErrorMessage(err, 'No se pudo buscar empresas.'),
              );
              return of([]);
            }),
          );
      }),
    );

    this.catalogosService.obtenerSucursales().subscribe({
      next: (response) => (this.branches = response.data),
      error: () =>
        this.notificationService.showError(
          'No se pudieron cargar las sucursales.',
        ),
    });

    this.catalogosService.obtenerTiposDocumento().subscribe({
      next: (response) => (this.documentTypes = response.data),
      error: () =>
        this.notificationService.showError(
          'No se pudieron cargar los tipos de documento.',
        ),
    });

    this.catalogosService.obtenerMetodosPago().subscribe({
      next: (response) => (this.paymentMethods = response.data.filter((m) => m.isActive)),
      error: () =>
        this.notificationService.showError(
          'No se pudieron cargar los métodos de pago.',
        ),
    });
  }

  onCustomerSelected(event: any) {
    this.frmInvoice.get('customerId')?.setValue(event.option.value.customerId);
  }

  clearCustomer(event: Event): void {
    event.stopPropagation();
    this.customerControl.setValue(null);
    this.frmInvoice.get('customerId')?.setValue(null);
  }

  displayFn(customer: ICompanySearchResult): string {
    return customer ? `${customer.businessName} — RUC ${customer.taxId}` : '';
  }

  addItem() {
    this.dialog.open(DialogAddItemFacturaComponent, { data: { isAdd: true } });
  }

  guardarFactura() {
    if (this.guardando) {
      return;
    }

    if (this.frmInvoice.invalid) {
      this.notificationService.showError(
        'Debe completar todos los campos obligatorios.',
      );
      return;
    }

    if (this.invoiceStoreService.items().length === 0) {
      this.notificationService.showError(
        'Debe agregar al menos un producto o servicio a la factura.',
      );
      return;
    }

    const req: IInvoiceCreateRequest = {
      customerId: this.frmInvoice.get('customerId')?.value,
      branchId: this.frmInvoice.get('branchId')?.value,
      documentTypeId: this.frmInvoice.get('documentTypeId')?.value,
      serie: this.frmInvoice.get('serie')?.value,
      numero: this.frmInvoice.get('numero')?.value,
      issueDate: new Date(
        this.frmInvoice.get('issueDate')?.value,
      ).toISOString(),
      dueDate: new Date(this.frmInvoice.get('dueDate')?.value).toISOString(),
      currencyId: this.frmInvoice.get('currencyId')?.value,
      exchangeRate: this.frmInvoice.get('exchangeRate')?.value,
      paymentMethod: this.frmInvoice.get('paymentMethod')?.value,
      typePayment: this.frmInvoice.get('typePayment')?.value,
      daysCredit: this.frmInvoice.get('daysCredit')?.value,
      notes: this.frmInvoice.get('notes')?.value,
      details: this.invoiceStoreService.items().map((item) => ({
        productId: item.productId,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount,
      })),
      isIgvUnaffected: !!this.frmInvoice.get('isIgvUnaffected')?.value,
    };

    this.guardando = true;
    this.invoicesService.crearFactura(req).subscribe({
      next: (response) => {
        this.guardando = false;
        this.notificationService.showSuccessDialog(
          `Factura ${response.data.serie}-${response.data.numero} registrada. Total: ${response.data.total}`,
          '# ' + response.data.id,
        );
        this.frmInvoice.disable();
        this.customerControl.disable();
        this.router.navigate(['/facturacion/facturas', response.data.id]);
      },
      error: (err) => {
        this.guardando = false;
        this.notificationService.showError(
          extractErrorMessage(err, 'Ocurrió un error al registrar la factura.'),
        );
      },
    });
  }

  limpiar() {
    this.frmInvoice.enable();
    this.customerControl.enable();
    this.frmInvoice.reset({
      issueDate: new Date(),
      dueDate: new Date(),
      currencyId: 'PEN',
      exchangeRate: 1.0,
      typePayment: 'contado',
      daysCredit: 0,
      isIgvUnaffected: false,
    });
    this.customerControl.setValue(null);
    this.invoiceStoreService.resetState();
  }
}
