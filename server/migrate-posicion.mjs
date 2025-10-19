import { query } from './config/db.js';

async function migratePosicionField() {
  try {
    console.log('🔧 Ejecutando migración: Agregar campo posicion a model_has_products');
    
    // Verificar si la columna ya existe
    const checkColumnQuery = `
      SELECT COUNT(*) as count 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = 'luma_demo' 
        AND TABLE_NAME = 'model_has_products' 
        AND COLUMN_NAME = 'posicion'
    `;
    
    const columnCheck = await query(checkColumnQuery);
    const columnExists = columnCheck[0].count > 0;
    
    if (columnExists) {
      console.log('✅ Columna posicion ya existe');
    } else {
      // Agregar la columna
      const addColumnQuery = `
        ALTER TABLE model_has_products 
        ADD COLUMN posicion INT NULL COMMENT "Posición del producto dentro del espacio"
      `;
      await query(addColumnQuery);
      console.log('✅ Columna posicion agregada');
    }
    
    // Verificar si el índice ya existe
    const checkIndexQuery = `
      SELECT COUNT(*) as count 
      FROM INFORMATION_SCHEMA.STATISTICS 
      WHERE TABLE_SCHEMA = 'luma_demo' 
        AND TABLE_NAME = 'model_has_products' 
        AND INDEX_NAME = 'idx_model_has_products_posicion'
    `;
    
    const indexCheck = await query(checkIndexQuery);
    const indexExists = indexCheck[0].count > 0;
    
    if (indexExists) {
      console.log('✅ Índice idx_model_has_products_posicion ya existe');
    } else {
      // Crear el índice
      const addIndexQuery = `
        CREATE INDEX idx_model_has_products_posicion 
        ON model_has_products(model_id, espacio_id, posicion)
      `;
      await query(addIndexQuery);
      console.log('✅ Índice idx_model_has_products_posicion creado');
    }
    
    // Verificar si ya hay registros con posiciones
    const checkPositionsQuery = `
      SELECT COUNT(*) as count 
      FROM model_has_products 
      WHERE posicion IS NOT NULL AND deleted_at IS NULL
    `;
    
    const positionCheck = await query(checkPositionsQuery);
    const hasPositions = positionCheck[0].count > 0;
    
    if (hasPositions) {
      console.log('✅ Ya hay registros con posiciones asignadas');
    } else {
      console.log('📝 Asignando posiciones a registros existentes...');
      
      // Obtener todos los registros agrupados por model_id y espacio_id
      const getRecordsQuery = `
        SELECT id, model_id, espacio_id
        FROM model_has_products 
        WHERE deleted_at IS NULL
        ORDER BY model_id, espacio_id, id ASC
      `;
      
      const records = await query(getRecordsQuery);
      
      // Asignar posiciones manualmente
      let currentModelId = null;
      let currentEspacioId = null;
      let position = 1;
      
      for (const record of records) {
        if (currentModelId !== record.model_id || currentEspacioId !== record.espacio_id) {
          // Nuevo grupo, reiniciar posición
          position = 1;
          currentModelId = record.model_id;
          currentEspacioId = record.espacio_id;
        }
        
        // Actualizar la posición del registro
        await query(`UPDATE model_has_products SET posicion = ? WHERE id = ?`, [position, record.id]);
        position++;
      }
      
      console.log(`✅ ${records.length} registros actualizados con posiciones`);
    }
    
    // Mostrar resumen
    const summaryQuery = `
      SELECT 
        COUNT(*) as total_registros,
        COUNT(CASE WHEN posicion IS NOT NULL THEN 1 END) as registros_con_posicion,
        COUNT(CASE WHEN posicion IS NULL THEN 1 END) as registros_sin_posicion
      FROM model_has_products 
      WHERE deleted_at IS NULL
    `;
    
    const summary = await query(summaryQuery);
    console.log('📊 Resumen de la migración:', summary[0]);
    
    console.log('🎉 Migración completada exitosamente');
    
  } catch (error) {
    console.error('❌ Error durante la migración:', error);
    process.exit(1);
  }
}

// Ejecutar la migración
migratePosicionField();
