import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Api } from './services/api';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  apps: any[] = [];
  subappsPorApp: { [appId: number]: any[] } = {};
  appPorSubapp: { [subappId: number]: number } = {};
  appTieneSubapps: { [appId: number]: boolean } = {};
  appExpandidaId: number | null = null;
  userIdInput: string = '';
  userFiltroId: string = '';
  userFiltroNombre: string = '';
  userFiltroApellidos: string = '';
  userFiltroEmail: string = '';
  userFiltroEmpresaId: string = '';
  userEmpresaDropdownAbierto: boolean = false;
  userEmpresaBusqueda: string = '';
  usuariosEncontrados: any[] = [];
  usuarioSeleccionado: any | null = null;
  buscandoUsuarios: boolean = false;
  busquedaUsuariosRealizada: boolean = false;
  empresasDisponibles: any[] = [];
  companyIdInput: string = '';
  companyDropdownAbierto: boolean = false;
  companyBusqueda: string = '';
  companyUsers: any[] = [];
  cargandoCompanyUsers: boolean = false;
  companyUserSeleccionado: any | null = null;
  exclusionUsersPanelAbierto: boolean = false;
  companyUsersFiltroNombre: string = '';
  companyUsersFiltroApellidos: string = '';
  companyUsersFiltroEmail: string = '';
  exclusionAppsSeleccionadas: number[] = [];
  exclusionSubappsSeleccionadas: number[] = [];
  exclusionAppExpandidaId: number | null = null;
  rolesDisponibles: any[] = [];
  rolSeleccionadoId: string = '';
  rolNombreInput: string = '';
  rolDescripcionInput: string = '';
  roleAppsSeleccionadas: number[] = [];
  roleSubappsSeleccionadas: number[] = [];
  roleAppExpandidaId: number | null = null;
  rolAccionActual: '' | 'crear' | 'actualizar' | 'eliminar' = '';
  userRolesSeleccionados: number[] = [];
  cargandoRolesUsuario: boolean = false;
  guardandoRolesUsuario: boolean = false;
  mensajeTexto: string = '';
  mensajeTipo: 'ok' | 'error' | 'info' = 'info';
  modoActual: 'usuario' | 'empresa' | 'roles' = 'usuario';
  appsSeleccionadas: number[] = [];
  subappsSeleccionadas: number[] = [];

  constructor(private api: Api) { }

  ngOnInit() {
    this.cargarApps();
    this.cargarEmpresasDisponibles();
    this.cargarRoles();
  }

  mostrarMensaje(texto: string, tipo: 'ok' | 'error' | 'info' = 'info') {
    this.mensajeTexto = texto;
    this.mensajeTipo = tipo;
  }

  limpiarMensaje() {
    this.mensajeTexto = '';
    this.mensajeTipo = 'info';
  }

  cambiarModo(modoNuevo: 'usuario' | 'empresa' | 'roles') {
    this.modoActual = modoNuevo;
    this.limpiarMensaje();
    this.userIdInput = '';
    this.userFiltroId = '';
    this.userFiltroNombre = '';
    this.userFiltroApellidos = '';
    this.userFiltroEmail = '';
    this.userFiltroEmpresaId = '';
    this.userEmpresaDropdownAbierto = false;
    this.userEmpresaBusqueda = '';
    this.usuariosEncontrados = [];
    this.usuarioSeleccionado = null;
    this.buscandoUsuarios = false;
    this.busquedaUsuariosRealizada = false;
    this.userRolesSeleccionados = [];
    this.cargandoRolesUsuario = false;
    this.guardandoRolesUsuario = false;
    this.companyIdInput = '';
    this.companyDropdownAbierto = false;
    this.companyBusqueda = '';
    this.companyUsers = [];
    this.cargandoCompanyUsers = false;
    this.companyUserSeleccionado = null;
    this.exclusionUsersPanelAbierto = false;
    this.companyUsersFiltroNombre = '';
    this.companyUsersFiltroApellidos = '';
    this.companyUsersFiltroEmail = '';
    this.exclusionAppsSeleccionadas = [];
    this.exclusionSubappsSeleccionadas = [];
    this.exclusionAppExpandidaId = null;
    this.rolSeleccionadoId = '';
    this.rolNombreInput = '';
    this.rolDescripcionInput = '';
    this.roleAppsSeleccionadas = [];
    this.roleSubappsSeleccionadas = [];
    this.roleAppExpandidaId = null;
    this.rolAccionActual = '';
    this.appsSeleccionadas = [];
    this.subappsSeleccionadas = [];
    this.appPorSubapp = {};
    this.appExpandidaId = null;

    if (modoNuevo === 'roles') {
      this.cargarRoles();
    }
  }

  buscarUsuarios() {
    const filtros = {
      id: this.userFiltroId,
      nombre: this.userFiltroNombre,
      apellidos: this.userFiltroApellidos,
      email: this.userFiltroEmail,
      id_empresa: this.userFiltroEmpresaId
    };

    const hayFiltros = [
      filtros.id,
      filtros.nombre,
      filtros.apellidos,
      filtros.email,
      filtros.id_empresa
    ].some((valor) => String(valor ?? '').trim().length > 0);

    if (!hayFiltros) {
      this.usuariosEncontrados = [];
      this.usuarioSeleccionado = null;
      this.userIdInput = '';
      this.busquedaUsuariosRealizada = false;
      return;
    }

    this.buscandoUsuarios = true;
    this.busquedaUsuariosRealizada = true;
    this.usuarioSeleccionado = null;
    this.userIdInput = '';
    this.userRolesSeleccionados = [];
    this.appsSeleccionadas = [];
    this.subappsSeleccionadas = [];
    this.appExpandidaId = null;
    this.api.searchUsers(filtros).subscribe({
      next: (usuarios) => {
        this.usuariosEncontrados = usuarios ?? [];
      },
      error: (error) => {
        console.error('Error al buscar usuarios:', error);
        this.usuariosEncontrados = [];
        this.buscandoUsuarios = false;
      },
      complete: () => {
        this.buscandoUsuarios = false;
      }
    });
  }

  onCambioFiltrosUsuario() {
    this.busquedaUsuariosRealizada = false;
    this.buscandoUsuarios = false;
    this.usuariosEncontrados = [];
    this.usuarioSeleccionado = null;
    this.userIdInput = '';
    this.userRolesSeleccionados = [];
    this.appsSeleccionadas = [];
    this.subappsSeleccionadas = [];
    this.appExpandidaId = null;
  }

  toggleUserEmpresaDropdown() {
    this.userEmpresaDropdownAbierto = !this.userEmpresaDropdownAbierto;
    if (!this.userEmpresaDropdownAbierto) {
      this.userEmpresaBusqueda = '';
    }
  }

  cerrarUserEmpresaDropdown() {
    this.userEmpresaDropdownAbierto = false;
    this.userEmpresaBusqueda = '';
  }

  seleccionarEmpresaFiltroUser(id: string) {
    this.userFiltroEmpresaId = id;
    this.cerrarUserEmpresaDropdown();
    this.onCambioFiltrosUsuario();
  }

  etiquetaEmpresaSeleccionadaUser() {
    if (!this.userFiltroEmpresaId) {
      return 'Todas';
    }

    const empresa = this.empresasDisponibles.find(
      (e: any) => String(e.id_enterprise) === String(this.userFiltroEmpresaId)
    );

    return empresa?.nfiscal ?? `#${this.userFiltroEmpresaId}`;
  }

  toggleCompanyDropdown() {
    this.companyDropdownAbierto = !this.companyDropdownAbierto;
    if (!this.companyDropdownAbierto) {
      this.companyBusqueda = '';
    }
  }

  cerrarCompanyDropdown() {
    this.companyDropdownAbierto = false;
    this.companyBusqueda = '';
  }

  seleccionarEmpresaFiltroCompany(id: string) {
    this.companyIdInput = id;
    this.cerrarCompanyDropdown();
    this.appsSeleccionadas = [];
    this.subappsSeleccionadas = [];
    this.appExpandidaId = null;
    this.companyUsers = [];
    this.companyUserSeleccionado = null;
    this.exclusionUsersPanelAbierto = false;
    this.companyUsersFiltroNombre = '';
    this.companyUsersFiltroApellidos = '';
    this.companyUsersFiltroEmail = '';
    this.exclusionAppsSeleccionadas = [];
    this.exclusionSubappsSeleccionadas = [];
    this.exclusionAppExpandidaId = null;

    if (!id) {
      return;
    }

    this.cargarPermisos();
  }

  etiquetaEmpresaSeleccionadaCompany() {
    if (!this.companyIdInput) {
      return 'Seleccionar empresa';
    }

    const empresa = this.empresasDisponibles.find(
      (e: any) => String(e.id_enterprise) === String(this.companyIdInput)
    );

    return empresa?.nfiscal ?? `#${this.companyIdInput}`;
  }

  cargarUsuariosEmpresa() {
    if (!this.companyIdInput) {
      this.companyUsers = [];
      return;
    }

    this.cargandoCompanyUsers = true;
    this.api.getCompanyUsers(Number(this.companyIdInput)).subscribe({
      next: (users) => {
        this.companyUsers = users ?? [];
      },
      error: (error) => {
        console.error('Error al cargar trabajadores de la empresa:', error);
        this.companyUsers = [];
      },
      complete: () => {
        this.cargandoCompanyUsers = false;
      }
    });
  }

  toggleExclusionUsersPanel() {
    if (!this.companyIdInput) {
      return;
    }

    this.exclusionUsersPanelAbierto = !this.exclusionUsersPanelAbierto;
    this.companyUserSeleccionado = null;
    this.exclusionAppsSeleccionadas = [];
    this.exclusionSubappsSeleccionadas = [];
    this.exclusionAppExpandidaId = null;

    if (this.exclusionUsersPanelAbierto && this.companyUsers.length === 0) {
      this.cargarUsuariosEmpresa();
    }
  }

  companyUsersFiltrados() {
    const nombre = String(this.companyUsersFiltroNombre ?? '').trim().toLowerCase();
    const apellidos = String(this.companyUsersFiltroApellidos ?? '').trim().toLowerCase();
    const email = String(this.companyUsersFiltroEmail ?? '').trim().toLowerCase();

    return this.companyUsers.filter((user: any) => {
      const uNombre = String(user?.nombre ?? '').toLowerCase();
      const uApellidos = String(user?.apellidos ?? '').toLowerCase();
      const uEmail = String(user?.email ?? '').toLowerCase();

      const okNombre = !nombre || uNombre.includes(nombre);
      const okApellidos = !apellidos || uApellidos.includes(apellidos);
      const okEmail = !email || uEmail.includes(email);

      return okNombre && okApellidos && okEmail;
    });
  }

  seleccionarUsuarioExclusionEmpresa(user: any) {
    this.companyUserSeleccionado = user;
    this.exclusionAppsSeleccionadas = [];
    this.exclusionSubappsSeleccionadas = [];
    this.exclusionAppExpandidaId = null;
    this.cargarExclusionesUsuarioEmpresa();
  }

  cerrarExclusionUsuarioEmpresa() {
    this.companyUserSeleccionado = null;
    this.exclusionAppsSeleccionadas = [];
    this.exclusionSubappsSeleccionadas = [];
    this.exclusionAppExpandidaId = null;
  }

  esUsuarioExclusionSeleccionado(user: any) {
    return this.companyUserSeleccionado?.id_user === user?.id_user;
  }

  cargarExclusionesUsuarioEmpresa() {
    if (!this.companyIdInput || !this.companyUserSeleccionado) {
      return;
    }

    this.api.getCompanyUserExclusions(
      Number(this.companyIdInput),
      Number(this.companyUserSeleccionado.id_user)
    ).subscribe({
      next: (grants) => this.aplicarExclusionesCargadas(grants),
      error: (err) => console.error('Error al cargar exclusiones del trabajador', err)
    });
  }

  aplicarExclusionesCargadas(grants: any[]) {
    const apps = new Set<number>();
    const subapps = new Set<number>();
    const mapaSubapps: { [subappId: number]: number } = {};

    grants.forEach((permiso: any) => {
      const appId = Number(permiso.id_app);
      const subappId = permiso.id_subapp === null ? null : Number(permiso.id_subapp);

      if (Number.isInteger(appId) && subappId === null) {
        apps.add(appId);
      }

      if (subappId !== null && Number.isInteger(subappId)) {
        subapps.add(subappId);
        if (Number.isInteger(appId)) {
          apps.add(appId);
          mapaSubapps[subappId] = appId;
        }
      }
    });

    this.exclusionAppsSeleccionadas = Array.from(apps);
    this.exclusionSubappsSeleccionadas = Array.from(subapps);
    this.appPorSubapp = { ...this.appPorSubapp, ...mapaSubapps };
  }

  appExclusionDisponible(appId: number) {
    return this.appsSeleccionadas.includes(Number(appId));
  }

  subappExclusionDisponible(subappId: number) {
    return this.subappsSeleccionadas.includes(Number(subappId));
  }

  cargarSubappsDeApp(appId: number, onLoaded?: () => void) {
    const appIdNum = Number(appId);
    if (this.subappsPorApp[appIdNum]) {
      if (onLoaded) {
        onLoaded();
      }
      return;
    }

    this.api.getSubapps(appIdNum).subscribe({
      next: (subappsData) => {
        this.subappsPorApp[appIdNum] = subappsData ?? [];
        this.subappsPorApp[appIdNum].forEach((subapp: any) => {
          this.appPorSubapp[Number(subapp.id_subapp)] = appIdNum;
        });
        if (onLoaded) {
          onLoaded();
        }
      },
      error: (err) => {
        console.error('Error al cargar subapps', err);
        this.subappsPorApp[appIdNum] = [];
        if (onLoaded) {
          onLoaded();
        }
      }
    });
  }

  estaAppExclusionSeleccionada(appId: number) {
    return this.exclusionAppsSeleccionadas.includes(Number(appId));
  }

  estaSubappExclusionSeleccionada(subappId: number) {
    return this.exclusionSubappsSeleccionadas.includes(Number(subappId));
  }

  toggleAppExclusion(appId: number, isChecked: boolean) {
    const appIdNum = Number(appId);
    if (!this.appExclusionDisponible(appIdNum)) {
      return;
    }

    if (isChecked) {
      if (!this.exclusionAppsSeleccionadas.includes(appIdNum)) {
        this.exclusionAppsSeleccionadas.push(appIdNum);
      }
      this.cargarSubappsDeApp(appIdNum, () => this.marcarTodasSubappsExclusion(appIdNum));
      return;
    }

    this.exclusionAppsSeleccionadas = this.exclusionAppsSeleccionadas.filter((id) => id !== appIdNum);
    this.exclusionSubappsSeleccionadas = this.exclusionSubappsSeleccionadas.filter(
      (subappId) => this.appPorSubapp[subappId] !== appIdNum
    );
  }

  toggleSubappExclusion(appId: number, subappId: any, isChecked: boolean) {
    const appIdNum = Number(appId);
    const subappIdNum = Number(subappId);
    if (!this.appExclusionDisponible(appIdNum) || !this.subappExclusionDisponible(subappIdNum)) {
      return;
    }

    this.appPorSubapp[subappIdNum] = appIdNum;

    if (isChecked) {
      if (!this.exclusionSubappsSeleccionadas.includes(subappIdNum)) {
        this.exclusionSubappsSeleccionadas.push(subappIdNum);
      }
      return;
    }

    this.exclusionSubappsSeleccionadas = this.exclusionSubappsSeleccionadas.filter((id) => id !== subappIdNum);
  }

  toggleSubappsExclusion(appId: number) {
    if (!this.appPuedeExpandirse(appId)) {
      return;
    }

    if (this.exclusionAppExpandidaId === appId) {
      this.exclusionAppExpandidaId = null;
      return;
    }

    this.exclusionAppExpandidaId = appId;

    this.cargarSubappsDeApp(appId);
  }

  appEstaExpandidaExclusion(appId: number) {
    return this.exclusionAppExpandidaId === Number(appId);
  }

  getAppExpandidaExclusion() {
    if (this.exclusionAppExpandidaId === null) {
      return null;
    }

    return this.apps.find((app) => Number(app.id_app) === this.exclusionAppExpandidaId) ?? null;
  }

  marcarTodasSubappsExclusion(appId: number) {
    const appIdNum = Number(appId);
    if (!this.appExclusionDisponible(appIdNum)) {
      return;
    }

    const subapps = this.subappsPorApp[appIdNum] ?? [];
    const actuales = new Set(this.exclusionSubappsSeleccionadas);

    subapps.forEach((subapp: any) => {
      const subappId = Number(subapp.id_subapp);
      if (!this.subappExclusionDisponible(subappId)) {
        return;
      }
      this.appPorSubapp[subappId] = appIdNum;
      actuales.add(subappId);
    });

    this.exclusionSubappsSeleccionadas = Array.from(actuales);
  }

  desmarcarTodasSubappsExclusion(appId: number) {
    const appIdNum = Number(appId);
    const subapps = this.subappsPorApp[appIdNum] ?? [];
    const idsSubapps = new Set(subapps.map((subapp: any) => Number(subapp.id_subapp)));

    this.exclusionSubappsSeleccionadas = this.exclusionSubappsSeleccionadas.filter((id) => !idsSubapps.has(id));
  }

  guardarExclusionesUsuarioEmpresa() {
    if (!this.companyIdInput || !this.companyUserSeleccionado) {
      this.mostrarMensaje('Debes seleccionar empresa y trabajador', 'error');
      return;
    }

    this.api.updateCompanyUserExclusions(
      Number(this.companyIdInput),
      Number(this.companyUserSeleccionado.id_user),
      this.exclusionAppsSeleccionadas,
      this.exclusionSubappsSeleccionadas
    ).subscribe({
      next: () => this.mostrarMensaje('Exclusiones del trabajador actualizadas', 'ok'),
      error: () => this.mostrarMensaje('Error al guardar exclusiones', 'error')
    });
  }

  limpiarExclusionesUsuarioEmpresa() {
    if (!this.companyIdInput || !this.companyUserSeleccionado) {
      this.mostrarMensaje('Debes seleccionar empresa y trabajador', 'error');
      return;
    }

    this.exclusionAppsSeleccionadas = [];
    this.exclusionSubappsSeleccionadas = [];

    this.api.updateCompanyUserExclusions(
      Number(this.companyIdInput),
      Number(this.companyUserSeleccionado.id_user),
      [],
      []
    ).subscribe({
      next: () => this.mostrarMensaje('Exclusiones eliminadas para el trabajador', 'ok'),
      error: () => this.mostrarMensaje('Error al limpiar exclusiones', 'error')
    });
  }

  tieneFiltrosUsuario() {
    return [
      this.userFiltroId,
      this.userFiltroNombre,
      this.userFiltroApellidos,
      this.userFiltroEmail,
      this.userFiltroEmpresaId
    ].some((valor) => String(valor ?? '').trim().length > 0);
  }

  seleccionarUsuario(usuario: any) {
    this.usuarioSeleccionado = usuario;
    this.userIdInput = String(usuario.id_user);
    this.cargarPermisos();
    this.cargarRolesUsuario(Number(usuario.id_user));
  }

  esUsuarioSeleccionado(usuario: any) {
    return this.usuarioSeleccionado?.id_user === usuario?.id_user;
  }

  emailVisible(valor: any) {
    const texto = String(valor ?? '').trim();
    if (!texto) {
      return '';
    }

    const pareceDni = /^[0-9]{8}[a-zA-Z]$/.test(texto);
    if (pareceDni || !texto.includes('@')) {
      return '';
    }

    return texto;
  }

  cargarRoles() {
    this.api.getRoles().subscribe({
      next: (data) => {
        this.rolesDisponibles = data ?? [];
      },
      error: (error) => {
        console.error('Error al cargar roles:', error);
        this.rolesDisponibles = [];
      }
    });
  }

  cargarRolesUsuario(userId: number) {
    if (!Number.isInteger(userId) || userId <= 0) {
      this.userRolesSeleccionados = [];
      return;
    }

    this.cargandoRolesUsuario = true;
    this.api.getUserRoles(userId).subscribe({
      next: (rows) => {
        this.userRolesSeleccionados = (rows ?? []).map((rol: any) => Number(rol.id_rol));
      },
      error: (error) => {
        console.error('Error al cargar roles del usuario:', error);
        this.userRolesSeleccionados = [];
      },
      complete: () => {
        this.cargandoRolesUsuario = false;
      }
    });
  }

  estaRoleAsignadoUsuario(roleId: number) {
    return this.userRolesSeleccionados.includes(Number(roleId));
  }

  toggleRoleUsuarioAsignado(roleId: number, isChecked: boolean) {
    const roleIdNum = Number(roleId);

    if (isChecked) {
      if (!this.userRolesSeleccionados.includes(roleIdNum)) {
        this.userRolesSeleccionados.push(roleIdNum);
      }
      return;
    }

    this.userRolesSeleccionados = this.userRolesSeleccionados.filter((id) => id !== roleIdNum);
  }

  guardarRolesUsuarioSeleccionado() {
    if (!this.usuarioSeleccionado?.id_user) {
      this.mostrarMensaje('Debes seleccionar un empleado', 'error');
      return;
    }

    const userId = Number(this.usuarioSeleccionado.id_user);
    this.guardandoRolesUsuario = true;
    this.api.updateUserRoles(userId, this.userRolesSeleccionados).subscribe({
      next: () => {
        this.mostrarMensaje('Roles asignados y permisos aplicados al usuario', 'ok');
        this.cargarRolesUsuario(userId);
        this.cargarPermisos();
      },
      error: (error) => {
        console.error('Error al guardar roles del usuario:', error);
        this.mostrarMensaje('Error al asignar roles al usuario', 'error');
      },
      complete: () => {
        this.guardandoRolesUsuario = false;
      }
    });
  }

  prepararNuevoRol() {
    this.rolSeleccionadoId = '';
    this.rolNombreInput = '';
    this.rolDescripcionInput = '';
    this.roleAppsSeleccionadas = [];
    this.roleSubappsSeleccionadas = [];
    this.roleAppExpandidaId = null;
  }

  iniciarAccionCrearRol() {
    this.rolAccionActual = 'crear';
    this.prepararNuevoRol();
  }

  seleccionarRolDesdeLista(rol: any) {
    if (!rol?.id_rol) {
      return;
    }
    this.rolAccionActual = 'actualizar';
    this.seleccionarRol(String(rol.id_rol));
  }

  seleccionarRol(roleId: string) {
    if (!roleId) {
      this.prepararNuevoRol();
      return;
    }

    this.rolSeleccionadoId = String(roleId);
    this.roleAppExpandidaId = null;
    const rol = this.rolesDisponibles.find((item: any) => String(item.id_rol) === String(roleId));
    this.rolNombreInput = rol?.nombre ?? this.rolNombreInput;
    this.rolDescripcionInput = rol?.descripcion ?? this.rolDescripcionInput;

    this.api.getRoleGrants(Number(roleId)).subscribe({
      next: (grants) => this.aplicarPermisosRolCargados(grants),
      error: (error) => {
        console.error('Error al cargar permisos del rol:', error);
        this.roleAppsSeleccionadas = [];
        this.roleSubappsSeleccionadas = [];
      }
    });
  }

  aplicarPermisosRolCargados(grants: any[]) {
    const apps = new Set<number>();
    const subapps = new Set<number>();
    const mapaSubapps: { [subappId: number]: number } = {};

    grants.forEach((permiso: any) => {
      const appId = Number(permiso.id_app);
      const subappId = permiso.id_subapp === null ? null : Number(permiso.id_subapp);

      if (Number.isInteger(appId) && subappId === null) {
        apps.add(appId);
      }

      if (subappId !== null && Number.isInteger(subappId)) {
        subapps.add(subappId);
        if (Number.isInteger(appId)) {
          apps.add(appId);
          mapaSubapps[subappId] = appId;
        }
      }
    });

    this.roleAppsSeleccionadas = Array.from(apps);
    this.roleSubappsSeleccionadas = Array.from(subapps);
    this.appPorSubapp = { ...this.appPorSubapp, ...mapaSubapps };
  }

  roleEstaAppSeleccionada(appId: number) {
    return this.roleAppsSeleccionadas.includes(Number(appId));
  }

  roleEstaSubappSeleccionada(subappId: number) {
    return this.roleSubappsSeleccionadas.includes(Number(subappId));
  }

  toggleRoleAppPermiso(appId: number, isChecked: boolean) {
    const appIdNum = Number(appId);
    if (isChecked) {
      if (!this.roleAppsSeleccionadas.includes(appIdNum)) {
        this.roleAppsSeleccionadas.push(appIdNum);
      }
      return;
    }

    this.roleAppsSeleccionadas = this.roleAppsSeleccionadas.filter((id) => id !== appIdNum);
    this.roleSubappsSeleccionadas = this.roleSubappsSeleccionadas.filter(
      (subappId) => this.appPorSubapp[subappId] !== appIdNum
    );
  }

  toggleRoleSubappPermiso(appId: number, subappId: any, isChecked: boolean) {
    if (!this.roleEstaAppSeleccionada(appId)) {
      return;
    }

    const appIdNum = Number(appId);
    const subappIdNum = Number(subappId);
    this.appPorSubapp[subappIdNum] = appIdNum;

    if (isChecked) {
      if (!this.roleSubappsSeleccionadas.includes(subappIdNum)) {
        this.roleSubappsSeleccionadas.push(subappIdNum);
      }
      return;
    }

    this.roleSubappsSeleccionadas = this.roleSubappsSeleccionadas.filter((id) => id !== subappIdNum);
  }

  toggleRoleSubapps(appId: number) {
    if (!this.appPuedeExpandirse(appId)) {
      return;
    }

    if (this.roleAppExpandidaId === appId) {
      this.roleAppExpandidaId = null;
      return;
    }

    this.roleAppExpandidaId = appId;
    this.cargarSubappsDeApp(appId);
  }

  roleAppEstaExpandida(appId: number) {
    return this.roleAppExpandidaId === Number(appId);
  }

  getRoleAppExpandida() {
    if (this.roleAppExpandidaId === null) {
      return null;
    }

    return this.apps.find((app) => Number(app.id_app) === this.roleAppExpandidaId) ?? null;
  }

  marcarTodasSubappsRol(appId: number) {
    const appIdNum = Number(appId);
    if (!this.roleEstaAppSeleccionada(appIdNum)) {
      return;
    }

    const subapps = this.subappsPorApp[appIdNum] ?? [];
    const actuales = new Set(this.roleSubappsSeleccionadas);

    subapps.forEach((subapp: any) => {
      const subappId = Number(subapp.id_subapp);
      this.appPorSubapp[subappId] = appIdNum;
      actuales.add(subappId);
    });

    this.roleSubappsSeleccionadas = Array.from(actuales);
  }

  desmarcarTodasSubappsRol(appId: number) {
    const appIdNum = Number(appId);
    const subapps = this.subappsPorApp[appIdNum] ?? [];
    const idsSubapps = new Set(subapps.map((subapp: any) => Number(subapp.id_subapp)));

    this.roleSubappsSeleccionadas = this.roleSubappsSeleccionadas.filter((id) => !idsSubapps.has(id));
  }

  guardarRol() {
    const nombre = String(this.rolNombreInput ?? '').trim();
    if (!nombre) {
      this.mostrarMensaje('El nombre del rol es obligatorio', 'error');
      return;
    }

    if (this.rolAccionActual === 'actualizar' && !this.rolSeleccionadoId) {
      this.mostrarMensaje('Selecciona un rol para actualizar', 'error');
      return;
    }

    const payload = {
      nombre,
      descripcion: String(this.rolDescripcionInput ?? '').trim(),
      appsIds: this.roleAppsSeleccionadas,
      subappsIds: this.roleSubappsSeleccionadas
    };

    if (this.rolAccionActual === 'actualizar') {
      const roleId = Number(this.rolSeleccionadoId);
      this.api.updateRole(roleId, payload).subscribe({
        next: () => {
          this.mostrarMensaje('Rol actualizado', 'ok');
          this.cargarRoles();
          this.seleccionarRol(String(roleId));
        },
        error: (error) => {
          console.error('Error al actualizar rol:', error);
          this.mostrarMensaje('Error al actualizar el rol', 'error');
        }
      });
      return;
    }

    this.api.createRole(payload).subscribe({
      next: (response) => {
        this.mostrarMensaje('Rol creado', 'ok');
        this.cargarRoles();
        this.prepararNuevoRol();
        this.rolAccionActual = 'crear';
      },
      error: (error) => {
        console.error('Error al crear rol:', error);
        this.mostrarMensaje('Error al crear el rol', 'error');
      }
    });
  }

  eliminarRolSeleccionado() {
    if (!this.rolSeleccionadoId) {
      this.mostrarMensaje('Selecciona un rol', 'error');
      return;
    }

    const roleId = Number(this.rolSeleccionadoId);
    const rolNombre = String(this.rolNombreInput ?? '').trim() || `#${roleId}`;
    const confirmado = confirm(`Se eliminara el rol "${rolNombre}". Quieres continuar?`);
    if (!confirmado) {
      return;
    }

    this.api.deleteRole(roleId).subscribe({
      next: () => {
        this.mostrarMensaje('Rol eliminado', 'ok');
        this.prepararNuevoRol();
        this.rolAccionActual = '';
        this.cargarRoles();
      },
      error: (error) => {
        console.error('Error al eliminar rol:', error);
        this.mostrarMensaje('Error al eliminar el rol', 'error');
      }
    });
  }

  cargarApps() {
    this.api.getApps().subscribe({
      next: (data) => {
        this.apps = data;
        this.cargarIndicadoresSubapps();
      },
      error: (error) => {
        console.error('Error al cargar las aplicaciones:', error);
      }
    });
  }

  cargarEmpresasDisponibles() {
    this.api.getCompanies().subscribe({
      next: (data) => {
        this.empresasDisponibles = data ?? [];
      },
      error: (error) => {
        console.error('Error al cargar empresas disponibles:', error);
        this.empresasDisponibles = [];
      }
    });
  }

  empresasDisponiblesFiltradas() {
    const texto = String(this.userEmpresaBusqueda ?? '').trim().toLowerCase();
    if (!texto) {
      return this.empresasDisponibles;
    }

    return this.empresasDisponibles.filter((empresa: any) => {
      const nombre = String(empresa?.nfiscal ?? '').toLowerCase();
      const id = String(empresa?.id_enterprise ?? '');
      return nombre.includes(texto) || id.includes(texto);
    });
  }

  empresasDisponiblesFiltradasCompany() {
    const texto = String(this.companyBusqueda ?? '').trim().toLowerCase();
    if (!texto) {
      return this.empresasDisponibles;
    }

    return this.empresasDisponibles.filter((empresa: any) => {
      const nombre = String(empresa?.nfiscal ?? '').toLowerCase();
      const id = String(empresa?.id_enterprise ?? '');
      return nombre.includes(texto) || id.includes(texto);
    });
  }

  cargarIndicadoresSubapps() {
    if (this.apps.length === 0) {
      this.appTieneSubapps = {};
      return;
    }

    const peticiones = this.apps.map((app) =>
      this.api.getSubapps(Number(app.id_app)).pipe(catchError(() => of([])))
    );

    forkJoin(peticiones).subscribe((resultados: any[]) => {
      const estado: { [appId: number]: boolean } = {};

      this.apps.forEach((app, idx) => {
        const appId = Number(app.id_app);
        const subapps = resultados[idx] ?? [];
        estado[appId] = Array.isArray(subapps) && subapps.length > 0;
      });

      this.appTieneSubapps = estado;
    });
  }

  appPuedeExpandirse(appId: number) {
    return this.appTieneSubapps[Number(appId)] === true;
  }

  toggleSubapps(appId: number) {
    if (!this.appPuedeExpandirse(appId)) {
      return;
    }

    if (this.appExpandidaId === appId) {
      this.appExpandidaId = null;
      return;
    }

    this.appExpandidaId = appId;

    this.cargarSubappsDeApp(appId);
  }

  appEstaExpandida(appId: number) {
    return this.appExpandidaId === Number(appId);
  }

  getAppExpandida() {
    if (this.appExpandidaId === null) {
      return null;
    }

    return this.apps.find((app) => Number(app.id_app) === this.appExpandidaId) ?? null;
  }

  cargarPermisos() {
    if (this.modoActual === 'roles') {
      return;
    }

    if (this.modoActual === 'usuario') {
      if (!this.userIdInput) {
        this.mostrarMensaje('Debes seleccionar un usuario', 'error');
        return;
      }

      this.api.getUserGrants(Number(this.userIdInput)).subscribe({
        next: (grants) => this.aplicarPermisosCargados(grants),
        error: (err) => console.error('Error al cargar permisos del usuario', err)
      });
      return;
    }

    if (!this.companyIdInput) {
      this.mostrarMensaje('Debes seleccionar una empresa', 'error');
      return;
    }

    this.api.getCompanyGrants(Number(this.companyIdInput)).subscribe({
      next: (grants) => this.aplicarPermisosCargados(grants),
      error: (err) => console.error('Error al cargar permisos de empresa', err)
    });
  }

  aplicarPermisosCargados(grants: any[]) {
    const apps = new Set<number>();
    const subapps = new Set<number>();
    const mapaSubapps: { [subappId: number]: number } = {};

    grants.forEach((permiso: any) => {
      const appId = Number(permiso.id_app);
      const subappId = permiso.id_subapp === null ? null : Number(permiso.id_subapp);

      if (Number.isInteger(appId) && subappId === null) {
        apps.add(appId);
      }

      if (subappId !== null && Number.isInteger(subappId)) {
        subapps.add(subappId);
        if (Number.isInteger(appId)) {
          // Compatibilidad con datos antiguos: si llega una subapp activa,
          // marcamos tambien su app padre aunque no exista grant de bloque.
          apps.add(appId);
          mapaSubapps[subappId] = appId;
        }
      }
    });

    this.appsSeleccionadas = Array.from(apps);
    this.subappsSeleccionadas = Array.from(subapps);
    this.appPorSubapp = { ...this.appPorSubapp, ...mapaSubapps };
  }

  estaAppSeleccionada(appId: number) {
    return this.appsSeleccionadas.includes(Number(appId));
  }

  estaSubappSeleccionada(subappId: number) {
    return this.subappsSeleccionadas.includes(Number(subappId));
  }

  toggleAppPermiso(appId: number, isChecked: boolean) {
    const appIdNum = Number(appId);

    if (isChecked) {
      if (!this.appsSeleccionadas.includes(appIdNum)) {
        this.appsSeleccionadas.push(appIdNum);
      }
      return;
    }

    this.appsSeleccionadas = this.appsSeleccionadas.filter((id) => id !== appIdNum);
    this.subappsSeleccionadas = this.subappsSeleccionadas.filter(
      (subappId) => this.appPorSubapp[subappId] !== appIdNum
    );
  }

  toggleSubappPermiso(appId: number, subappId: any, isChecked: boolean) {
    if (!this.estaAppSeleccionada(appId)) {
      return;
    }

    const subappIdNum = Number(subappId);
    this.appPorSubapp[subappIdNum] = Number(appId);

    if (isChecked) {
      if (!this.subappsSeleccionadas.includes(subappIdNum)) {
        this.subappsSeleccionadas.push(subappIdNum);
      }
      return;
    }

    this.subappsSeleccionadas = this.subappsSeleccionadas.filter((id) => id !== subappIdNum);
  }

  marcarTodasSubapps(appId: number) {
    const appIdNum = Number(appId);
    if (!this.estaAppSeleccionada(appIdNum)) {
      return;
    }

    const subapps = this.subappsPorApp[appIdNum] ?? [];
    const actuales = new Set(this.subappsSeleccionadas);

    subapps.forEach((subapp: any) => {
      const subappId = Number(subapp.id_subapp);
      this.appPorSubapp[subappId] = appIdNum;
      actuales.add(subappId);
    });

    this.subappsSeleccionadas = Array.from(actuales);
  }

  desmarcarTodasSubapps(appId: number) {
    const appIdNum = Number(appId);
    const subapps = this.subappsPorApp[appIdNum] ?? [];
    const idsSubapps = new Set(subapps.map((subapp: any) => Number(subapp.id_subapp)));

    this.subappsSeleccionadas = this.subappsSeleccionadas.filter((id) => !idsSubapps.has(id));
  }

  guardarPermisos() {
    if (this.modoActual === 'roles') {
      return;
    }

    if (this.modoActual === 'usuario') {
      if (!this.userIdInput) {
        this.mostrarMensaje('Debes buscar un usuario', 'error');
        return;
      }

      const userId = Number(this.userIdInput);
      this.api.updateUserGrants(userId, this.appsSeleccionadas, this.subappsSeleccionadas).subscribe({
        next: () => this.mostrarMensaje('Permisos de usuario actualizados', 'ok'),
        error: () => this.mostrarMensaje('Error al guardar', 'error')
      });
      return;
    }

    if (!this.companyIdInput) {
      this.mostrarMensaje('Debes buscar una empresa', 'error');
      return;
    }

    const companyId = Number(this.companyIdInput);
    this.api.updateCompanyGrants(companyId, this.appsSeleccionadas, this.subappsSeleccionadas).subscribe({
      next: () => this.mostrarMensaje('Permisos de empresa actualizados', 'ok'),
      error: () => this.mostrarMensaje('Error al guardar', 'error')
    });
  }
}
