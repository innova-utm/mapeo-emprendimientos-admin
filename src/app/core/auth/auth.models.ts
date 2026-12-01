export const ADMIN_ROLE = 'administrador' as const;

export type EstadoUsuario = 'activo' | 'inactivo' | 'suspendido';

export interface AdminLoginDto {
  correo: string;
  contrasena: string;
}

export interface RefreshDto {
  refreshToken: string;
}

export interface TokensDto {
  accessToken: string;
  refreshToken: string;
  tipo: string;
  expiraEnSegundos: number;
}

export interface UsuarioPerfilDto {
  id: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  telefonoVerificado: boolean;
  correo: string | null;
  correoVerificado: boolean;
  estado: EstadoUsuario;
  rol: string;
  fechaCreacion: string;
}
