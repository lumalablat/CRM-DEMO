import axios from 'axios';

async function testEndpoint() {
  try {
    console.log('🔍 Probando endpoint con autenticación...');
    
    // Primero hacer login para obtener token
    const loginResponse = await axios.post('http://localhost:3000/api/auth/login', {
      email: 'admin@luma_demo.com',
      password: 'admin123'
    });
    
    console.log('🔍 Login exitoso, token obtenido');
    const token = loginResponse.data.token;
    
    // Ahora probar el endpoint de ciudades
    const citiesResponse = await axios.get('http://localhost:3000/api/clients/cities/list', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('🔍 Respuesta del endpoint:', citiesResponse.data);
    console.log('🔍 Número de ciudades:', citiesResponse.data.data?.length || 0);
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

testEndpoint().then(() => process.exit(0));
