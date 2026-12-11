// Archivo: src/index.ts
// Servidor para desarrollo local y Docker. En Vercel se usa api/index.ts.
import app from './app';

const PORT = process.env.PORT || 4001;

app.listen(PORT, () => {
    console.log(`🚀 Movies Service corriendo en http://localhost:${PORT}`);
});
