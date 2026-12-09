import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { compartirPdf, crearArchivoDocumento, FormatoDocumento } from '../../shared/compartir-pdf.util';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { IDetalleGuiaRetiro, IGuiaRetiro, IGuiaRetiroWgdDTO } from '../../interfaces/IDetalleGuiaRetiro';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { DatePipe, DecimalPipe } from '@angular/common';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { ButtonsheetPagosComponent } from '../../components/buttonsheet-pagos/buttonsheet-pagos.component';
import { MatChipsModule } from '@angular/material/chips';
import { ButtonsheetFechaEntregaComponent } from '../../components/buttonsheet-fecha-entrega/buttonsheet-fecha-entrega.component';
import { EmisionService } from '../../services/emision.service';
import { Subscription } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';
import { DialogQuestionComponent } from '../../components/dialog-question/dialog-question.component';
import { DialogDevolucionComponent } from '../../components/dialog-devolucion/dialog-devolucion.component';
import { TicketVentaComponent } from '../../components/ticket-venta/ticket-venta.component';
import { EmisionStoreService } from '../../services/emision.store.service';
import { IReqGuiaInfoPay } from '../../interfaces/IReqGuiaInfoPay';
import { LoginService } from '../../../../core/services/login.service';
import { IRecogerItemRequest } from '../../interfaces/IDevoluciones';
import { LoadingComponent } from '../../../../core/components/loading/loading.component';
import { NotificationServiceService } from '../../services/notification-service.service';
import { AlertDangerComponent } from '../../../../core/components/Alerts/alert-danger/alert-danger.component';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InspeccionService } from '../../services/inspeccion.service';
import { DialogInspeccionItemComponent } from '../../components/dialog-inspeccion-item/dialog-inspeccion-item.component';
import { DialogZapatillaItemComponent } from '../../components/dialog-zapatilla-item/dialog-zapatilla-item.component';
import { DialogAgregarFotosComponent } from '../../components/dialog-agregar-fotos/dialog-agregar-fotos.component';
import { DialogVerFotosComponent } from '../reportes/inspeccion-resumen/components/dialog-ver-fotos/dialog-ver-fotos.component';
import { WorkGuidePhotoResponse } from '../../interfaces/IInspeccion';
import { forkJoin } from 'rxjs';
import { map } from 'rxjs/operators';
import { DialogCambiarUbicacionComponent } from '../../components/dialog-cambiar-ubicacion/dialog-cambiar-ubicacion.component';
import { IWorkGuideDetailLocationResponse } from '../../interfaces/IUbicaciones';
import { PermissionsStoreService } from '../../../../core/services/permissions-store.service';
import { DialogAgregarItemGuiaComponent } from '../../components/dialog-agregar-item-guia/dialog-agregar-item-guia.component';
import { DialogAjustarCantidadItemComponent } from '../../components/dialog-ajustar-cantidad-item/dialog-ajustar-cantidad-item.component';

@Component({
  selector: 'app-recepcion-retirar',
  standalone: true,
  imports: [
    MatFormFieldModule, MatInputModule, MatButtonModule,
    FormsModule, MatIconModule, MatTableModule, MatCheckboxModule,
    DecimalPipe, MatBottomSheetModule, MatChipsModule, DatePipe,
    TicketVentaComponent, LoadingComponent, AlertDangerComponent,
    RouterModule, MatSlideToggleModule, MatTooltipModule, MatProgressSpinnerModule, MatMenuModule
  ],
  templateUrl: './recepcion-retirar.component.html',
  styleUrl: './recepcion-retirar.component.css'
})
export class RecepcionRetirarComponent implements OnInit, OnDestroy {

  numeroGuia: number | null = null;
  numeroSerie: string = '001';
  private _bottomSheet = inject(MatBottomSheet);
  emisionService = inject(EmisionService);
  readonly dialog = inject(MatDialog);
  readonly store = inject(EmisionStoreService);
  loginService = inject(LoginService);
  notificacionService = inject(NotificationServiceService);
  route = inject(ActivatedRoute);
  inspeccionService = inject(InspeccionService);
  permissionsStore = inject(PermissionsStoreService);

  guiaRetiroSubscription!: Subscription;
  estadoSituacionSubscription!: Subscription;
  UpdateInfoPagoSubscription!: Subscription;
  subscriptionConsulta!: Subscription;

  displayedColumns: string[] = [
    'cant',
    'productName',
    'observaciones',
    'precio',
    'total',
    'estadoSituacion',
    // 'estadoTrabajo',
    'operaciones'
  ];
  dataSource = new MatTableDataSource<IGuiaRetiroWgdDTO>([]);
  guiaRetiroData: IGuiaRetiro | null = null;
  clienteId = 0;

  bolCancelado = false;
  bolEntregado = false;
  loadingCancelado = false;
  bolBuscandoGuia = false;

  bolExisteCaja = true;
  msgValidacion = '';
  isSinCopia = false;

  zapatillasCategoryId: number | null = null;
  loadingReimprimir = false;
  loadingPdf = false;
  /** PDF/PNG ya generado pendiente de compartir (cuando el navegador pide un segundo toque). */
  pdfListo: { guiaId: number; formato: FormatoDocumento; archivo: File } | null = null;
  loadingFotosInspeccion = false;
  private fotoUrlsInspeccion = new Map<number, string>();

  ngOnDestroy(): void {
    if (this.guiaRetiroSubscription) this.guiaRetiroSubscription.unsubscribe();
    if (this.estadoSituacionSubscription) this.estadoSituacionSubscription.unsubscribe();
    if (this.UpdateInfoPagoSubscription) this.UpdateInfoPagoSubscription.unsubscribe();
    if (this.subscriptionConsulta) this.subscriptionConsulta.unsubscribe();
    this.liberarFotoUrlsInspeccion();
  }
  ngOnInit(): void {
    this.validarExisteCajaPorUsuario();
    this.cargarCategoriaZapatillas();
    this.route.params.subscribe(params => {
      if (params['numGuia']) {

        this.numeroSerie = params['serie'];
        this.numeroGuia = parseInt(params['numGuia']);

        console.log('params: antes de buscarGuia ==>', this.numeroGuia, this.numeroSerie);


        this.buscarGuia();
      }
    });
  }

  buscarGuia() {
    if (!this.numeroGuia) {
      return;
    }

    console.log('valor de serie guia:', this.numeroSerie);


    if (this.numeroSerie == '') {
      this.numeroSerie = "001";
    }


    this.bolBuscandoGuia = true;
    this.guiaRetiroSubscription = this.emisionService.ObtenerGuiaPorDocumento(this.numeroSerie, this.numeroGuia.toString())
      .subscribe({
        next: (resp) => {
          this.bolBuscandoGuia = false;
          if (!resp.success) {
            this.notificacionService.showErrorDialog('No se encontró la guía de retiro.', this.numeroGuia?.toString());
            return;
          }
          this.guiaRetiroData = resp.data;
          this.clienteId = resp.data.customerId;
          this.dataSource = new MatTableDataSource<IGuiaRetiroWgdDTO>(resp.data.workGuideDetailsDTO);
          this.bolCancelado = this.guiaRetiroData.estadoPago === 'PA';
          this.bolEntregado = this.guiaRetiroData.estadoSituacion === 'E';

          this.cargarStore();

        },
        error: (err) => {
          console.log(err);
          this.bolBuscandoGuia = false;
          this.notificacionService.showErrorDialog('No se encontró la guía de retiro.', this.numeroGuia?.toString());
          this.store.resetState();
          this.guiaRetiroData = null;
        }, complete: () => {
          console.log('complete() ObtenerGuiaPorDocumento');
        },
      })
  }

  validarExisteCajaPorUsuario(): void {
    this.subscriptionConsulta = this.emisionService.ListarCajaPorIdUser(this.loginService.getLoginData()?.userId || 0).subscribe({
      next: (data) => {
        if (data.success) {
          if (!data.data) {
            this.bolExisteCaja = false;
          }
        } else {
          this.bolExisteCaja = false;
        }
      },
      error: (err) => {
        this.notificacionService.showError(err);
        this.bolExisteCaja = false;
        this.msgValidacion = err;
      },
      complete: () => {
        console.log('complete obtenerCajaPorUsuario()');
      }
    });
  }

  cargarStore() {
    console.log('cargando store:', this.guiaRetiroData);
    if (!this.guiaRetiroData) {
      return;
    }

    this.store.resetState();
    this.store.addRecepcion(this.guiaRetiroData.tipoRecepcion);
    this.store.addPago({ tipo: this.guiaRetiroData.tipoPago, monto: this.guiaRetiroData.acuenta });
    this.store.addSinCopia(this.isSinCopia);
    this.store.addDocumento({
      tipoDoc: 'GS',
      serieDoc: this.guiaRetiroData.serieGuia,
      numeroDoc: this.guiaRetiroData.numeroGuia,
      fechaEmision: this.guiaRetiroData.fechaOperacion,
      fechaEntrega: this.guiaRetiroData.fechaHoraEntrega
    });
    this.store.addCliente({
      codigo: this.guiaRetiroData.customerId,
      nombre: this.guiaRetiroData.customerName,
      telefono: this.guiaRetiroData.customerPhone
    });

    this.guiaRetiroData.workGuideDetailsDTO.forEach((item) => {
      this.store.add({
        codProd: item.productId.toString(),
        nomProd: item.product.description,
        Cant: item.cant,
        Precio: item.precio,
        Subtotal: item.total,
        Obs: item.observaciones,
        Identificador: item.identificador
      });
    });

  }

  devolverPrenda(ele: IGuiaRetiroWgdDTO) {

    var dialogDevolver = this.dialog.open(DialogDevolucionComponent,
      { data: { idItem: ele.id, monto: ele.total } });

    dialogDevolver.afterClosed().subscribe((respuesta) => {
      if (respuesta.ok) {
        ele.estadoSituacion = 'D';
        ele.fechaDevolucion = respuesta.fechaDevolucion;
        if (respuesta.descontar) {
          if (this.guiaRetiroData) {
            this.guiaRetiroData.saldo = this.guiaRetiroData.saldo! - ele.total;
          }
        }

        this.notificacionService.showSuccessDialog(respuesta.descontar ? 'Se descontó el monto de la devolución y se registro como salida en GASTOS.' : 'Se registro la devolución.');

      }
    });
  }

  cancelar(event: any) {
    if (event.checked) {
      var dialogCancelar = this._bottomSheet.open(ButtonsheetPagosComponent,
        { data: { idGuia: this.guiaRetiroData?.id, verTipoPago: false } });

      dialogCancelar.afterDismissed().subscribe((respuesta) => {
        if (respuesta.data.id === 'CA') {
          this.bolCancelado = false;
          return;
        }

        let objInfoPago: IReqGuiaInfoPay = {
          id: this.guiaRetiroData?.id || 0,
          tipoPago: respuesta.data.id,
          descripcionPago: respuesta.data.tipo,
          fechaPago: new Date().toISOString(), //esta fecha se envia pero no se usa en el backend
          estadoPago: 'PA',
          idUser: this.loginService.getLoginData()?.userId || 0
        }

        this.loadingCancelado = true;
        this.UpdateInfoPagoSubscription = this.emisionService.ActualizarGuiaInfoPago(this.guiaRetiroData!.id, objInfoPago)
          .subscribe({
            next: (respBack) => {
              this.loadingCancelado = false;
              this.bolCancelado = true;
              // this.guiaRetiroData!.tipoPagoCancelacion = respuesta.data.id;
              // this.guiaRetiroData!.fechaPago = respBack.data;
              // this.guiaRetiroData!.saldo = 0;
              this.buscarGuia();
            },
            error: (err) => {
              console.log(err);
              this.bolCancelado = false;
              this.loadingCancelado = false;
            },
            complete: () => {
              console.log('completado ActualizarGuiaInfoPago()');
            }
          });
      });
    }
  }

  actualizarEstadoEntrega(event: any) {
    if (event.checked) {
      this.loadingCancelado = true;
      this.estadoSituacionSubscription = this.emisionService.ActualizarEstadoRecojo(this.guiaRetiroData!.id).subscribe({
        next: (resp) => {
          this.loadingCancelado = false;
          if (!resp.success) {
            this.bolEntregado = false;
            return;
          }
          this.buscarGuia();
          // this.bolEntregado = true;
          // this.guiaRetiroData!.estadoSituacion = 'E';
          // this.guiaRetiroData!.fechaRecojo = new Date().toUTCString();

        },
        error: (err) => {
          console.log(err);
          this.loadingCancelado = false;
        }, complete: () => {
          console.log('complete() ActualizarEstadoRecojo');
        },
      });
    }
  }

  cambiarEntrega(item: IDetalleGuiaRetiro) {
    console.log('cambiando fecha entrega:', item);
    this._bottomSheet.open(ButtonsheetFechaEntregaComponent);
  }

  anularGuia() {
    console.log('anulando guia:', this.guiaRetiroData);
    if (!this.guiaRetiroData) {
      return;
    }

    if (this.guiaRetiroData.estadoPago === 'PA') {
      this.notificacionService.showErrorDialog('No se puede anular la guía porque ya se realizó el pago.');
      return;
    }

    this.dialog.open(DialogQuestionComponent, {
      data: { title: 'Anular Guía', message: '¿Está seguro de anular la guía de retiro?', msgButton: 'Anular' }
    }).afterClosed().subscribe((result) => {
      if (result === 'OK') {
        this.emisionService.AnularGuia(this.guiaRetiroData!.id).subscribe({
          next: (resp) => {
            if (!resp.success) {
              return;
            }
            this.guiaRetiroData!.estadoRegistro = 'I';
          },
          error: (err) => {
            console.log(err);
          }, complete: () => {
            console.log('complete() AnularGuia');
          },
        });
      }
    });
  }

  registrarAlerta() {
    console.log('registrar alerta:', this.guiaRetiroData);
    if (!this.guiaRetiroData) {
      return;
    }
    // this.store.registrarAlerta(this.guiaRetiroData.id);
  }

  listarAlertas() {
    console.log('listar alertas:', this.guiaRetiroData);
    if (!this.guiaRetiroData) {
      return;
    }
    this.emisionService.ListarAlertasPorGuiaId(this.guiaRetiroData.id).subscribe({
      next: (resp) => {
        console.log(resp);
      },
      error: (err) => {
        console.log(err);
      }, complete: () => {
        console.log('complete() ListarAlertasPorGuiaId');
      },
    });
  }

  previewGuia() {
    if (!this.guiaRetiroData) {
      return;
    }
    window.print();
  }

  imprimirGuia() {
    if (!this.guiaRetiroData || this.loadingReimprimir) {
      return;
    }

    this.loadingReimprimir = true;
    const printCopy = this.isSinCopia ? 0 : 1;
    this.emisionService.ReimprimirGuia(this.guiaRetiroData.id, printCopy).subscribe({
      next: (resp) => {
        this.loadingReimprimir = false;
        if (!resp.success) {
          this.notificacionService.showError(resp.message);
          return;
        }
        this.notificacionService.showSuccess(resp.message || 'Ticket enviado a reimprimir');
      },
      error: (err) => {
        this.loadingReimprimir = false;
        const mensaje = err?.error?.message || 'No se pudo reimprimir la guía.';
        this.notificacionService.showError(mensaje);
        if (err?.status === 404) {
          this.buscarGuia();
        }
      },
      complete: () => {
        console.log('complete() ReimprimirGuia');
      },
    });
  }

  get pdfListoParaCompartir(): boolean {
    return !!this.pdfListo && this.pdfListo.guiaId === this.guiaRetiroData?.id;
  }

  private get numeroGuiaRetiro(): string {
    return `${this.guiaRetiroData?.serieGuia ?? ''}-${this.guiaRetiroData?.numeroGuia ?? ''}`;
  }

  compartirPdfGuia(formato: FormatoDocumento) {
    if (!this.guiaRetiroData?.id || this.loadingPdf) {
      return;
    }

    if (this.pdfListoParaCompartir && this.pdfListo!.formato === formato) {
      this.compartirArchivoPdf(this.pdfListo!.archivo, formato);
      return;
    }

    const guiaId = this.guiaRetiroData.id;
    const numero = this.numeroGuiaRetiro;
    const etiqueta = formato === 'png' ? 'la imagen' : 'el PDF';
    this.pdfListo = null;
    this.loadingPdf = true;
    this.emisionService.obtenerDocumentoGuia(guiaId, formato).subscribe({
      next: (blob) => {
        this.loadingPdf = false;
        const archivo = crearArchivoDocumento(blob, `guia-${numero}`, formato);
        this.pdfListo = { guiaId, formato, archivo };
        this.compartirArchivoPdf(archivo, formato);
      },
      error: (err) => {
        this.loadingPdf = false;
        const mensaje = err?.status === 404 ? 'Guía no encontrada.' : `No se pudo generar ${etiqueta} de la guía.`;
        this.notificacionService.showError(mensaje);
      },
    });
  }

  private compartirArchivoPdf(archivo: File, formato: FormatoDocumento) {
    const nombre = formato === 'png' ? 'Imagen' : 'PDF';
    compartirPdf(archivo, `Guía ${this.numeroGuiaRetiro}`)
      .then((resultado) => {
        if (resultado === 'requiere-toque') {
          this.notificacionService.showSuccess(`${nombre} listo. Toca "Compartir" otra vez para enviarlo.`);
          return;
        }
        this.pdfListo = null;
      })
      .catch(() => {
        this.pdfListo = null;
        this.notificacionService.showError(`No se pudo compartir ${formato === 'png' ? 'la imagen' : 'el PDF'} de la guía.`);
      });
  }

  recogerPrendaxItem(item: IGuiaRetiroWgdDTO) {
    var dialogCancelar = this._bottomSheet.open(ButtonsheetPagosComponent,
      { data: { idGuia: this.guiaRetiroData?.id, verTipoPago: true, montoCobrar: item.total, soloRetiro: item.estadoPago == 'PA' ? false : true } });

    dialogCancelar.afterDismissed().subscribe((respuesta) => {

      if (!respuesta) {
        return;
      }

      if (respuesta.data.id === 'CA') {
        return;
      }

      let objRecoger: IRecogerItemRequest = {
        cobrarEfectivo: respuesta.checkCobrarEfectivo,
        monto: respuesta.montoCobrar,
        userId: this.loginService.getLoginData()?.userId || 0,
        tipoPago: respuesta.data.id,
        descripcionPago: respuesta.data.tipo
      }

      console.log('objRecoger:', objRecoger);


      this.UpdateInfoPagoSubscription = this.emisionService.RecogerPrenda(item.id, objRecoger)
        .subscribe({
          next: (respBack) => {
            if (!respBack.success) {
              return;
            }

            if (respuesta.checkCobrarEfectivo) {
              item.estadoPago = 'PA';
              this.guiaRetiroData!.saldo = this.guiaRetiroData!.saldo - respuesta.montoCobrar;
            }
            item.estadoSituacion = 'E';
            item.fechaRecojo = new Date().toUTCString();
          },
          error: (err) => {
            console.log(err.error);
          },
          complete: () => {
            console.log('completado ActualizarGuiaInfoPago()');
          }
        });
    });
  }

  onChangueToggleSinCopia(event: any) {
    this.store.addSinCopia(event.checked);
  }

  cargarCategoriaZapatillas() {
    this.emisionService.listarCategoriasSevicios().subscribe({
      next: (categorias) => {
        const zapatillas = categorias.find(c => c.name.trim().toLowerCase() === 'zapatillas');
        this.zapatillasCategoryId = zapatillas ? zapatillas.id : null;
      },
      error: (err) => {
        console.log(err);
      }
    });
  }

  esZapatilla(item: IGuiaRetiroWgdDTO): boolean {
    return this.zapatillasCategoryId != null && item.product.catServiceId === this.zapatillasCategoryId;
  }

  abrirInspeccion(item: IGuiaRetiroWgdDTO) {
    this.dialog.open(DialogInspeccionItemComponent, {
      data: { workGuideDetailId: item.id, productName: item.product.name }
    });
  }

  formatearTelefono(telefono: string | undefined | null): string {
    if (!telefono) {
      return '';
    }
    return telefono.replace(/\D/g, '').match(/.{1,3}/g)?.join('-') || telefono;
  }

  abrirZapatilla(item: IGuiaRetiroWgdDTO) {
    this.dialog.open(DialogZapatillaItemComponent, {
      data: { workGuideDetailId: item.id, productName: item.product.name }
    });
  }

  abrirAgregarFotos(): void {
    if (!this.guiaRetiroData?.id) {
      return;
    }
    this.dialog.open(DialogAgregarFotosComponent, {
      data: { workGuideId: this.guiaRetiroData.id },
      width: '480px'
    });
  }

  verFotosInspeccion(): void {
    if (!this.guiaRetiroData?.id || this.loadingFotosInspeccion) {
      return;
    }

    this.loadingFotosInspeccion = true;
    this.inspeccionService.obtenerFotosPorGuia(this.guiaRetiroData.id).subscribe({
      next: (resp) => {
        const fotos = resp.data.photos;
        if (!fotos || fotos.length === 0) {
          this.loadingFotosInspeccion = false;
          this.notificacionService.showError('Esta guía no tiene fotos de inspección registradas.');
          return;
        }
        this.descargarYMostrarFotosInspeccion(this.agruparFotosPorEtapa(fotos));
      },
      error: (err) => {
        console.log(err);
        this.loadingFotosInspeccion = false;
        this.notificacionService.showError('No se pudieron cargar las fotos de inspección.');
      }
    });
  }

  private descargarYMostrarFotosInspeccion(fotos: WorkGuidePhotoResponse[]): void {
    this.liberarFotoUrlsInspeccion();

    forkJoin(
      fotos.map((foto) =>
        this.inspeccionService.descargarFotoGuia(foto.id, true).pipe(
          map((blob) => ({ id: foto.id, url: URL.createObjectURL(blob) }))
        )
      )
    ).subscribe({
      next: (descargas) => {
        descargas.forEach(({ id, url }) => this.fotoUrlsInspeccion.set(id, url));
        this.loadingFotosInspeccion = false;
        this.dialog.open(DialogVerFotosComponent, {
          width: '440px',
          maxWidth: '95vw',
          data: { fotos, fotoUrls: this.fotoUrlsInspeccion, startIndex: 0 }
        });
      },
      error: (err) => {
        console.log(err);
        this.loadingFotosInspeccion = false;
        this.notificacionService.showError('No se pudieron descargar las fotos de inspección.');
      }
    });
  }

  private liberarFotoUrlsInspeccion(): void {
    this.fotoUrlsInspeccion.forEach((url) => URL.revokeObjectURL(url));
    this.fotoUrlsInspeccion.clear();
  }

  private static readonly ORDEN_ETAPAS: Record<string, number> = {
    Recojo: 0,
    Revision: 1,
    Entrega: 2,
  };

  private agruparFotosPorEtapa(fotos: WorkGuidePhotoResponse[]): WorkGuidePhotoResponse[] {
    return [...fotos].sort((a, b) => {
      const ordenA = RecepcionRetirarComponent.ORDEN_ETAPAS[a.stage] ?? 99;
      const ordenB = RecepcionRetirarComponent.ORDEN_ETAPAS[b.stage] ?? 99;
      return ordenA - ordenB;
    });
  }

  private static readonly UBICACION_LABELS: Record<string, string> = {
    L: 'Lavandería',
    P: 'Planta',
    A: 'Almacén',
  };

  labelUbicacion(codigo: string | null | undefined): string {
    if (!codigo) return '';
    return RecepcionRetirarComponent.UBICACION_LABELS[codigo] || codigo;
  }

  cambiarUbicacion(item: IGuiaRetiroWgdDTO): void {
    const dialogRef = this.dialog.open(DialogCambiarUbicacionComponent, {
      data: { workGuideDetailId: item.id, productName: item.product.name, ubicacionActual: item.ubicacion }
    });

    dialogRef.afterClosed().subscribe((result: IWorkGuideDetailLocationResponse | null) => {
      if (!result) return;
      item.ubicacion = result.ubicacion;
      item.fechaEnvioUbicacion = result.fechaEnvio;
      item.fechaEntregaAproxUbicacion = result.fechaEntregaAprox;
    });
  }

  get puedeAjustarItems(): boolean {
    return this.permissionsStore.hasPermission('reception.emision.access')
      && !!this.guiaRetiroData
      && this.guiaRetiroData.estadoPago !== 'PA'
      && this.guiaRetiroData.estadoRegistro !== 'I';
  }

  puedeAnularItem(item: IGuiaRetiroWgdDTO): boolean {
    return this.puedeAjustarItems && item.estadoRegistro !== 'I';
  }

  agregarItem(): void {
    if (!this.guiaRetiroData) return;

    this.dialog.open(DialogAgregarItemGuiaComponent, {
      data: { workGuideMainId: this.guiaRetiroData.id },
      width: '480px'
    }).afterClosed().subscribe((result) => {
      if (result) {
        this.buscarGuia();
      }
    });
  }

  ajustarCantidad(item: IGuiaRetiroWgdDTO): void {
    this.dialog.open(DialogAjustarCantidadItemComponent, {
      data: {
        workGuideDetailId: item.id,
        productName: item.product.name,
        cantidadActual: item.cant,
        precioActual: item.precio,
        totalActual: item.total,
        esPorPeso: item.product.isPeso === 'S',
      },
      width: '420px'
    }).afterClosed().subscribe((result) => {
      if (result) {
        this.buscarGuia();
      }
    });
  }

  anularItem(item: IGuiaRetiroWgdDTO): void {
    this.dialog.open(DialogQuestionComponent, {
      data: { title: 'Anular Ítem', message: `¿Está seguro de anular el ítem "${item.product.name}"?`, msgButton: 'Anular' }
    }).afterClosed().subscribe((result) => {
      if (result !== 'OK') return;

      this.emisionService.anularItemGuia(item.id).subscribe({
        next: (resp) => {
          if (!resp.success) {
            this.notificacionService.showError(resp.message);
            return;
          }
          this.buscarGuia();
        },
        error: (err) => {
          this.notificacionService.showError(err?.error?.message || 'No se pudo anular el ítem.');
        }
      });
    });
  }
}
