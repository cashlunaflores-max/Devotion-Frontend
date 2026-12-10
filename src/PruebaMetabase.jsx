export default function PruebaMetabase() {
  return (
    <div style={{ padding: 20 }}>
      <h2>Prueba de Metabase</h2>
      <iframe
        src="http://localhost:3000/public/dashboard/b29bf192-420a-475c-adc7-48a4b7933b41"
        width="100%"
        height="600"
        style={{ border: 0 }}
        title="Prueba Metabase"
      />
    </div>
  );
}