import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, mensajeDeError } from '../utils/api';
import { guardarUsuario } from '../utils/session';
import { rutaInicial } from '../config/roles';
import './login.css';

/*
  Inicio de sesión (POST /api/auth/login).
  - 200: guarda el usuario en localStorage ('devotion_user') y va a la pantalla de su rol.
  - 401: el backend responde "Usuario o contraseña incorrectos."
  No hay JWT: el backend no valida permisos, el frontend decide la pantalla según nombre_rol.
*/
export default function Login() {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const entrar = async (e) => {
    e.preventDefault();
    if (enviando) return;
    setError('');
    setEnviando(true);
    try {
      const usuario = await api.post('/api/auth/login', { user_name: userName.trim(), password });
      guardarUsuario(usuario);
      navigate(rutaInicial(usuario.nombre_rol), { replace: true });
    } catch (err) {
      setError(mensajeDeError(err));
      setEnviando(false);
    }
  };

  return (
    <div className="lg-page">
      <form className="lg-card" onSubmit={entrar}>
        <div className="lg-logo">D</div>
        <h1>Devotion</h1>
        <p className="lg-sub">Inicia sesión para continuar</p>

        <label htmlFor="lg-user">Usuario</label>
        <input id="lg-user" value={userName} onChange={(e) => setUserName(e.target.value)} autoComplete="username" autoFocus required />

        <label htmlFor="lg-pass">Contraseña</label>
        <input id="lg-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />

        {error && <div className="lg-error" role="alert">{error}</div>}

        <button type="submit" disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
      </form>
    </div>
  );
}
