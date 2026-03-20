import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Api {
  private baseUrl = 'http://localhost:3000/api';
  constructor(private http: HttpClient) { }

  //Obtener todas las aplicaciones
  getApps(): Observable<any> {
    return this.http.get(`${this.baseUrl}/apps`);
  }

  //Obtener todas las subaplicaciones de una aplicacion
  getSubapps(appId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/apps/${appId}/subapps`)
  }

  //Obtener todos los permisos de un usuario
  getUserGrants(userId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/users/${userId}/grants`)
  }

  // Buscar usuarios por filtros
  searchUsers(filters: {
    id?: string | number;
    nombre?: string | number;
    apellidos?: string | number;
    email?: string | number;
    id_empresa?: string | number;
  }): Observable<any> {
    const query = new URLSearchParams();
    const id = String(filters.id ?? '').trim();
    const nombre = String(filters.nombre ?? '').trim();
    const apellidos = String(filters.apellidos ?? '').trim();
    const email = String(filters.email ?? '').trim();
    const idEmpresa = String(filters.id_empresa ?? '').trim();

    if (id) query.set('id', id);
    if (nombre) query.set('nombre', nombre);
    if (apellidos) query.set('apellidos', apellidos);
    if (email) query.set('email', email);
    if (idEmpresa) query.set('id_empresa', idEmpresa);

    return this.http.get(`${this.baseUrl}/users/search?${query.toString()}`);
  }

  //Actualizar los permisos de usuario
  updateUserGrants(userId: number, appsIds: number[], subappsIds: number[]): Observable<any> {
    return this.http.post(`${this.baseUrl}/users/${userId}/grants`, { appsIds, subappsIds });
  }

  // Obtener permisos de una EMPRESA
  getCompanyGrants(companyId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/companies/${companyId}/grants`);
  }

  // Listado completo de empresas
  getCompanies(): Observable<any> {
    return this.http.get(`${this.baseUrl}/companies`);
  }

  // Buscar empresas por id o nombre fiscal
  searchCompanies(filters: {
    id?: string | number;
    nfiscal?: string | number;
  }): Observable<any> {
    const query = new URLSearchParams();
    const id = String(filters.id ?? '').trim();
    const nfiscal = String(filters.nfiscal ?? '').trim();

    if (id) query.set('id', id);
    if (nfiscal) query.set('nfiscal', nfiscal);

    return this.http.get(`${this.baseUrl}/companies/search?${query.toString()}`);
  }

  // Guardar permisos de una EMPRESA
  updateCompanyGrants(companyId: number, appsIds: number[], subappsIds: number[]): Observable<any> {
    return this.http.post(`${this.baseUrl}/companies/${companyId}/grants`, { appsIds, subappsIds });
  }

  // Trabajadores de una empresa
  getCompanyUsers(companyId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/companies/${companyId}/users`);
  }

  // Exclusiones de grants para un trabajador dentro de una empresa
  getCompanyUserExclusions(companyId: number, userId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/companies/${companyId}/users/${userId}/exclusions`);
  }

  // Guardar exclusiones de grants para un trabajador dentro de una empresa
  updateCompanyUserExclusions(
    companyId: number,
    userId: number,
    appsIds: number[],
    subappsIds: number[]
  ): Observable<any> {
    return this.http.post(`${this.baseUrl}/companies/${companyId}/users/${userId}/exclusions`, {
      appsIds,
      subappsIds
    });
  }

  // Roles
  getRoles(): Observable<any> {
    return this.http.get(`${this.baseUrl}/roles`);
  }

  getRoleGrants(roleId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/roles/${roleId}/grants`);
  }

  createRole(payload: {
    nombre: string;
    descripcion?: string;
    appsIds: number[];
    subappsIds: number[];
  }): Observable<any> {
    return this.http.post(`${this.baseUrl}/roles`, payload);
  }

  updateRole(
    roleId: number,
    payload: {
      nombre: string;
      descripcion?: string;
      appsIds: number[];
      subappsIds: number[];
    }
  ): Observable<any> {
    return this.http.put(`${this.baseUrl}/roles/${roleId}`, payload);
  }

  deleteRole(roleId: number): Observable<any> {
    return this.http.delete(`${this.baseUrl}/roles/${roleId}`);
  }

  // Roles por usuario
  getUserRoles(userId: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/users/${userId}/roles`);
  }

  updateUserRoles(userId: number, roleIds: number[]): Observable<any> {
    return this.http.post(`${this.baseUrl}/users/${userId}/roles`, { roleIds });
  }

}
