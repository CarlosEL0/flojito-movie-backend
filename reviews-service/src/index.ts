// Archivo: src/index.ts
// Servidor para desarrollo local y Docker. En Vercel se usa api/index.ts.
import app from './app';
import { envs } from './config/envs';

app.listen(envs.PORT, () => {
    console.log(`📝 Reviews Service corriendo en http://localhost:${envs.PORT}`);
});
