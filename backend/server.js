const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');

const app = express();
const port = 3000;

// Configuración básica
app.use(cors());
app.use(express.json());

// Configuración de la conexión a la base de datos
const dbConfig = {
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: 'Zagetrep@14',
    database: 'isar'
};

let pool;

async function initDB() {
    try {
        pool = mysql.createPool(dbConfig);
        // Probamos la conexión
        const connection = await pool.getConnection();
        console.log('Conexión a la base de datos establecida correctamente.');
        connection.release();
    } catch (error) {
        console.error('Error al conectar a la base de datos:', error.message);
    }
}

initDB();

function normalizarIds(ids) {
    if (!Array.isArray(ids)) {
        return [];
    }

    return [...new Set(
        ids
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0)
    )];
}

function normalizarTexto(valor) {
    if (typeof valor !== 'string') {
        return '';
    }

    return valor.trim();
}

async function usuarioPerteneceAEmpresa(userId, companyId) {
    const [rows] = await pool.query(
        'SELECT 1 FROM danubio_users WHERE id_user = ? AND id_empresa = ? LIMIT 1',
        [userId, companyId]
    );
    return rows.length > 0;
}

async function construirIdsGrants(appsIdsInput, subappsIdsInput, options = {}) {
    const {
        exigirSubappsDentroDeApps = true
    } = options;

    const appsIds = normalizarIds(appsIdsInput);
    const subappsIds = normalizarIds(subappsIdsInput);
    const idsAAgregar = new Set();

    let subappsFiltradas = [];
    if (subappsIds.length > 0) {
        const [subappsValidas] = await pool.query(
            'SELECT id_subapp, id_app FROM n5_apps_subapps WHERE id_subapp IN (?)',
            [subappsIds]
        );

        if (exigirSubappsDentroDeApps) {
            const appsPermitidas = new Set(appsIds);
            subappsFiltradas = subappsValidas
                .filter((subapp) => appsPermitidas.has(Number(subapp.id_app)))
                .map((subapp) => Number(subapp.id_subapp));
        } else {
            subappsFiltradas = subappsValidas.map((subapp) => Number(subapp.id_subapp));
        }
    }

    if (appsIds.length > 0) {
        const [grantsRealesApps] = await pool.query(
            'SELECT id_grant FROM n5_apps_grants WHERE id_app IN (?) AND id_subapp IS NULL',
            [appsIds]
        );
        grantsRealesApps.forEach((grant) => idsAAgregar.add(grant.id_grant));
    }

    if (subappsFiltradas.length > 0) {
        let grantsRealesSubapps;
        if (exigirSubappsDentroDeApps) {
            [grantsRealesSubapps] = await pool.query(
                'SELECT id_grant FROM n5_apps_grants WHERE id_subapp IN (?) AND id_app IN (?)',
                [subappsFiltradas, appsIds]
            );
        } else {
            [grantsRealesSubapps] = await pool.query(
                'SELECT id_grant FROM n5_apps_grants WHERE id_subapp IN (?)',
                [subappsFiltradas]
            );
        }
        grantsRealesSubapps.forEach((grant) => idsAAgregar.add(grant.id_grant));
    }

    return Array.from(idsAAgregar);
}

async function obtenerIdsRolesValidos(roleIdsInput, executor = pool) {
    const roleIds = normalizarIds(roleIdsInput);
    if (roleIds.length === 0) {
        return [];
    }

    const [rows] = await executor.query(
        'SELECT id_rol FROM n5_rols WHERE id_rol IN (?)',
        [roleIds]
    );

    return rows.map((row) => Number(row.id_rol));
}

async function obtenerIdsGrantsPorRoles(roleIds, executor = pool) {
    if (!Array.isArray(roleIds) || roleIds.length === 0) {
        return [];
    }

    const [rows] = await executor.query(
        'SELECT DISTINCT id_grant FROM n5_rols_grants WHERE id_rol IN (?)',
        [roleIds]
    );

    return rows.map((row) => Number(row.id_grant));
}

async function reemplazarGrantsUsuario(userId, grantIds, executor) {
    await executor.query('DELETE FROM n5_user_grants WHERE id_user = ?', [userId]);

    if (grantIds.length > 0) {
        const valoresInsert = grantIds.map((grantId) => [userId, grantId]);
        await executor.query(
            'INSERT INTO n5_user_grants (id_user, id_grant) VALUES ?',
            [valoresInsert]
        );
    }
}

async function recomputarGrantsUsuarioDesdeRoles(userId, executor) {
    const [rolesRows] = await executor.query(
        'SELECT id_rol FROM n5_user_roles WHERE id_user = ?',
        [userId]
    );
    const roleIds = rolesRows.map((row) => Number(row.id_rol));
    const grantIds = await obtenerIdsGrantsPorRoles(roleIds, executor);
    await reemplazarGrantsUsuario(userId, grantIds, executor);

    return {
        roleIds,
        grantIds
    };
}

// --- RUTAS PARA USUARIOS ---

app.get('/', (req, res) => {
    res.send('API del Sistema de Permisos funcionando.');
});

//Obtener la lista de apps
app.get('/api/apps', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM n5_apps');
        res.json(rows);
    } catch (error) {
        console.error('Error en /api/apps:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

//Obtener las subapps de una app
app.get('/api/apps/:appId/subapps', async (req, res) => {
    try {
        const { appId } = req.params;
        const [rows] = await pool.query('SELECT * FROM n5_apps_subapps WHERE id_app = ?', [appId]);
        res.json(rows);
    } catch (error) {
        console.error('Error en /api/apps/:appId/subapps:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

//Obtener los permisos vinculados a una subapp
app.get('/api/apps/:appId/subapps/:subappId/grants', async (req, res) => {
    try {
        const { appId, subappId } = req.params;
        const [rows] = await pool.query('SELECT * FROM n5_apps_grants WHERE id_app = ? AND id_subapp = ?', [appId, subappId]);
        res.json(rows);
    } catch (error) {
        console.error('Error en grants de subapp:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

//Obtener los permisos que tiene activos un usuario concreto
app.get('/api/users/:userId/grants', async (req, res) => {
    try {
        const { userId } = req.params;
        const query = `
            SELECT ug.id_grant, ag.id_subapp, ag.id_app 
            FROM n5_user_grants ug 
            JOIN n5_apps_grants ag ON ug.id_grant = ag.id_grant 
            WHERE ug.id_user = ?
        `;
        const [rows] = await pool.query(query, [userId]);
        res.json(rows);
    } catch (error) {
        console.error('Error en grants de usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener roles asignados a un usuario
app.get('/api/users/:userId/roles', async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({ error: 'userId invalido' });
        }

        const [rows] = await pool.query(`
            SELECT r.id_rol, r.nombre, r.descripcion
            FROM n5_user_roles ur
            JOIN n5_rols r ON r.id_rol = ur.id_rol
            WHERE ur.id_user = ?
            ORDER BY r.nombre ASC
        `, [userId]);

        res.json(rows);
    } catch (error) {
        console.error('Error al obtener roles de usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Asignar multiples roles a un usuario y aplicar sus grants automaticamente
app.post('/api/users/:userId/roles', async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        const roleIdsInput = req.body?.roleIds;
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({ error: 'userId invalido' });
        }

        const [userRows] = await pool.query(
            'SELECT 1 FROM danubio_users WHERE id_user = ? LIMIT 1',
            [userId]
        );
        if (userRows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const roleIds = await obtenerIdsRolesValidos(roleIdsInput, pool);

        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            await connection.query('DELETE FROM n5_user_roles WHERE id_user = ?', [userId]);

            if (roleIds.length > 0) {
                const valoresInsertRoles = roleIds.map((roleId) => [userId, roleId]);
                await connection.query(
                    'INSERT INTO n5_user_roles (id_user, id_rol) VALUES ?',
                    [valoresInsertRoles]
                );
            }

            const { grantIds } = await recomputarGrantsUsuarioDesdeRoles(userId, connection);

            await connection.commit();
            res.json({
                success: true,
                roleIds,
                grantsAplicados: grantIds.length
            });
        } catch (dbError) {
            await connection.rollback();
            throw dbError;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error al asignar roles a usuario:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Buscar usuarios por id, nombre, apellidos o email
app.get('/api/users/search', async (req, res) => {
    try {
        const id = Number(req.query.id);
        const idEmpresa = Number(req.query.id_empresa);
        const nombre = normalizarTexto(req.query.nombre);
        const apellidos = normalizarTexto(req.query.apellidos);
        const email = normalizarTexto(req.query.email);

        const whereParts = [];
        const params = [];

        if (Number.isInteger(id) && id > 0) {
            whereParts.push('id_user = ?');
            params.push(id);
        }

        if (nombre) {
            whereParts.push('nombre LIKE ?');
            params.push(`%${nombre}%`);
        }

        if (apellidos) {
            whereParts.push('apellidos LIKE ?');
            params.push(`%${apellidos}%`);
        }

        if (email) {
            whereParts.push('email LIKE ?');
            params.push(`%${email}%`);
        }

        if (Number.isInteger(idEmpresa)) {
            whereParts.push('id_empresa = ?');
            params.push(idEmpresa);
        }

        if (whereParts.length === 0) {
            return res.json([]);
        }

        const query = `
            SELECT id_user, nombre, apellidos, email
            FROM danubio_users
            WHERE ${whereParts.join(' AND ')}
            ORDER BY id_user DESC
        `;

        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (error) {
        console.error('Error en busqueda de usuarios:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

app.post('/api/users/:userId/grants', async (req, res) => {
    try {
        const { userId } = req.params;
        const { appsIds, subappsIds } = req.body;
        const idsAAgregar = await construirIdsGrants(appsIds, subappsIds);
        console.log(`Guardando usuario ${userId} - appsIds:`, appsIds, 'subappsIds:', subappsIds, 'grants:', idsAAgregar);

        // Borrar los antiguos y metemos los nuevos (Todo o nada)
        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            // Borramos TODOS los permisos actuales del usuario
            await connection.query('DELETE FROM n5_user_grants WHERE id_user = ?', [userId]);

            // Insertamos los nuevos permisos (si hay alguno marcado)
            if (idsAAgregar.length > 0) {
                // Preparamos los valores para el INSERT múltiple
                const valoresInsert = idsAAgregar.map(grantId => [userId, grantId]);
                await connection.query(
                    'INSERT INTO n5_user_grants (id_user, id_grant) VALUES ?',
                    [valoresInsert]
                );
            }
            // Confirmamos los cambios en la BD
            await connection.commit();
            res.json({ success: true, message: 'Permisos actualizados correctamente' });
        } catch (dbError) {
            // Si algo falla, deshacemos todo para evitar dejar al usuario sin permisos a medias
            await connection.rollback();
            throw dbError;
        } finally {
            connection.release();
        }

    } catch (error) {
        console.error('Error al guardar los permisos', error);
        res.status(500).json({ error: 'Error interno del servidor' })
    }
});

// --- RUTAS PARA ROLES ---

// Listado de roles
app.get('/api/roles', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT
                r.id_rol,
                r.nombre,
                r.descripcion,
                COUNT(rg.id_grant) AS total_grants
            FROM n5_rols r
            LEFT JOIN n5_rols_grants rg
                ON rg.id_rol = r.id_rol
            GROUP BY r.id_rol, r.nombre, r.descripcion
            ORDER BY r.nombre ASC
        `);
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener roles:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Grants de un rol concreto
app.get('/api/roles/:roleId/grants', async (req, res) => {
    try {
        const roleId = Number(req.params.roleId);
        if (!Number.isInteger(roleId) || roleId <= 0) {
            return res.status(400).json({ error: 'roleId invalido' });
        }

        const [rows] = await pool.query(`
            SELECT
                rg.id_grant,
                ag.id_app,
                ag.id_subapp
            FROM n5_rols_grants rg
            JOIN n5_apps_grants ag
                ON ag.id_grant = rg.id_grant
            WHERE rg.id_rol = ?
        `, [roleId]);

        res.json(rows);
    } catch (error) {
        console.error('Error al obtener grants del rol:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Crear rol con grants
app.post('/api/roles', async (req, res) => {
    try {
        const nombre = normalizarTexto(req.body?.nombre);
        const descripcionNormalizada = normalizarTexto(req.body?.descripcion);
        const descripcion = descripcionNormalizada || null;
        const { appsIds, subappsIds } = req.body ?? {};

        if (!nombre) {
            return res.status(400).json({ error: 'El nombre del rol es obligatorio' });
        }

        const idsAAgregar = await construirIdsGrants(appsIds, subappsIds);

        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            const [insertRol] = await connection.query(
                'INSERT INTO n5_rols (nombre, descripcion) VALUES (?, ?)',
                [nombre, descripcion]
            );
            const roleId = Number(insertRol.insertId);

            if (idsAAgregar.length > 0) {
                const valoresInsert = idsAAgregar.map((grantId) => [roleId, grantId]);
                await connection.query(
                    'INSERT INTO n5_rols_grants (id_rol, id_grant) VALUES ?',
                    [valoresInsert]
                );
            }

            await connection.commit();
            res.json({ success: true, id_rol: roleId });
        } catch (dbError) {
            await connection.rollback();
            throw dbError;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error al crear rol:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Actualizar rol y sincronizar grants de usuarios con ese rol
app.put('/api/roles/:roleId', async (req, res) => {
    try {
        const roleId = Number(req.params.roleId);
        const nombre = normalizarTexto(req.body?.nombre);
        const descripcionNormalizada = normalizarTexto(req.body?.descripcion);
        const descripcion = descripcionNormalizada || null;
        const { appsIds, subappsIds } = req.body ?? {};

        if (!Number.isInteger(roleId) || roleId <= 0) {
            return res.status(400).json({ error: 'roleId invalido' });
        }
        if (!nombre) {
            return res.status(400).json({ error: 'El nombre del rol es obligatorio' });
        }

        const idsAAgregar = await construirIdsGrants(appsIds, subappsIds);

        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            const [updateRol] = await connection.query(
                'UPDATE n5_rols SET nombre = ?, descripcion = ? WHERE id_rol = ?',
                [nombre, descripcion, roleId]
            );
            if (updateRol.affectedRows === 0) {
                await connection.rollback();
                return res.status(404).json({ error: 'Rol no encontrado' });
            }

            await connection.query('DELETE FROM n5_rols_grants WHERE id_rol = ?', [roleId]);
            if (idsAAgregar.length > 0) {
                const valoresInsert = idsAAgregar.map((grantId) => [roleId, grantId]);
                await connection.query(
                    'INSERT INTO n5_rols_grants (id_rol, id_grant) VALUES ?',
                    [valoresInsert]
                );
            }

            const [usuariosRows] = await connection.query(
                'SELECT id_user FROM n5_user_roles WHERE id_rol = ?',
                [roleId]
            );
            for (const row of usuariosRows) {
                await recomputarGrantsUsuarioDesdeRoles(Number(row.id_user), connection);
            }

            await connection.commit();
            res.json({ success: true });
        } catch (dbError) {
            await connection.rollback();
            throw dbError;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error al actualizar rol:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Eliminar rol y sincronizar grants de usuarios afectados
app.delete('/api/roles/:roleId', async (req, res) => {
    try {
        const roleId = Number(req.params.roleId);
        if (!Number.isInteger(roleId) || roleId <= 0) {
            return res.status(400).json({ error: 'roleId invalido' });
        }

        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            const [usuariosRows] = await connection.query(
                'SELECT id_user FROM n5_user_roles WHERE id_rol = ?',
                [roleId]
            );
            const usuariosAfectados = usuariosRows.map((row) => Number(row.id_user));

            const [deleteRol] = await connection.query(
                'DELETE FROM n5_rols WHERE id_rol = ?',
                [roleId]
            );
            if (deleteRol.affectedRows === 0) {
                await connection.rollback();
                return res.status(404).json({ error: 'Rol no encontrado' });
            }

            for (const userId of usuariosAfectados) {
                await recomputarGrantsUsuarioDesdeRoles(userId, connection);
            }

            await connection.commit();
            res.json({ success: true });
        } catch (dbError) {
            await connection.rollback();
            throw dbError;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error al eliminar rol:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// --- RUTAS PARA EMPRESAS ---
// Listado completo de empresas (para selectores)
app.get('/api/companies', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT id_empresa AS id_enterprise, nfiscal
            FROM danubio_empresas
            ORDER BY nfiscal ASC
        `);
        res.json(rows);
    } catch (error) {
        console.error('Error en listado de empresas:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Buscar empresas por id o nombre fiscal (nfiscal)
app.get('/api/companies/search', async (req, res) => {
    try {
        const id = Number(req.query.id);
        const nfiscal = normalizarTexto(req.query.nfiscal);

        const whereParts = [];
        const params = [];

        if (Number.isInteger(id)) {
            whereParts.push('id_empresa = ?');
            params.push(id);
        }

        if (nfiscal) {
            whereParts.push('nfiscal LIKE ?');
            params.push(`%${nfiscal}%`);
        }

        if (whereParts.length === 0) {
            return res.json([]);
        }

        const query = `
            SELECT id_empresa AS id_enterprise, nfiscal
            FROM danubio_empresas
            WHERE ${whereParts.join(' AND ')}
            ORDER BY id_empresa DESC
        `;

        const [rows] = await pool.query(query, params);
        res.json(rows);
    } catch (error) {
        console.error('Error en busqueda de empresas:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Trabajadores de una empresa
app.get('/api/companies/:companyId/users', async (req, res) => {
    try {
        const companyId = Number(req.params.companyId);
        if (!Number.isInteger(companyId)) {
            return res.status(400).json({ error: 'companyId invalido' });
        }

        const [rows] = await pool.query(`
            SELECT id_user, nombre, apellidos, email
            FROM danubio_users
            WHERE id_empresa = ?
            ORDER BY nombre ASC, apellidos ASC, id_user ASC
        `, [companyId]);

        res.json(rows);
    } catch (error) {
        console.error('Error al obtener trabajadores de empresa:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Exclusiones de un trabajador dentro del contexto de una empresa
app.get('/api/companies/:companyId/users/:userId/exclusions', async (req, res) => {
    try {
        const companyId = Number(req.params.companyId);
        const userId = Number(req.params.userId);

        if (!Number.isInteger(companyId) || !Number.isInteger(userId)) {
            return res.status(400).json({ error: 'companyId o userId invalido' });
        }

        const pertenece = await usuarioPerteneceAEmpresa(userId, companyId);
        if (!pertenece) {
            return res.status(404).json({ error: 'El usuario no pertenece a la empresa' });
        }

        const query = `
            SELECT DISTINCT
                CAST(e.id_grant AS UNSIGNED) AS id_grant,
                ag.id_app,
                ag.id_subapp
            FROM n5_company_grants_exclusion_users e
            JOIN n5_apps_grants ag
                ON ag.id_grant = CAST(e.id_grant AS UNSIGNED)
            JOIN n5_company_grants cg
                ON cg.id_grant = ag.id_grant
            WHERE e.id_user = ?
              AND cg.id_enterprise = ?
        `;

        const [rows] = await pool.query(query, [userId, companyId]);
        res.json(rows);
    } catch (error) {
        console.error('Error al obtener exclusiones de trabajador:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Guardar exclusiones de un trabajador dentro del contexto de una empresa
app.post('/api/companies/:companyId/users/:userId/exclusions', async (req, res) => {
    try {
        const companyId = Number(req.params.companyId);
        const userId = Number(req.params.userId);
        const { appsIds, subappsIds } = req.body;

        if (!Number.isInteger(companyId) || !Number.isInteger(userId)) {
            return res.status(400).json({ error: 'companyId o userId invalido' });
        }

        const pertenece = await usuarioPerteneceAEmpresa(userId, companyId);
        if (!pertenece) {
            return res.status(404).json({ error: 'El usuario no pertenece a la empresa' });
        }

        const [grantsEmpresaRows] = await pool.query(
            'SELECT id_grant FROM n5_company_grants WHERE id_enterprise = ?',
            [companyId]
        );
        const grantsEmpresaSet = new Set(grantsEmpresaRows.map((row) => Number(row.id_grant)));

        const grantsSolicitados = await construirIdsGrants(appsIds, subappsIds, {
            exigirSubappsDentroDeApps: false
        });
        const grantsFinales = [...new Set(
            grantsSolicitados.filter((grantId) => grantsEmpresaSet.has(Number(grantId)))
        )];

        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            await connection.query(
                'DELETE FROM n5_company_grants_exclusion_users WHERE id_user = ?',
                [userId]
            );

            if (grantsFinales.length > 0) {
                const valoresInsert = grantsFinales.map((grantId) => [userId, String(grantId)]);
                await connection.query(
                    'INSERT INTO n5_company_grants_exclusion_users (id_user, id_grant) VALUES ?',
                    [valoresInsert]
                );
            }

            await connection.commit();
            res.json({ success: true, message: 'Exclusiones actualizadas correctamente' });
        } catch (dbError) {
            await connection.rollback();
            throw dbError;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error al guardar exclusiones de trabajador:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Obtener los permisos de una EMPRESA concreta
app.get('/api/companies/:companyId/grants', async (req, res) => {
    try {
        const { companyId } = req.params;
        const query = `
            SELECT cg.id_grant, ag.id_subapp, ag.id_app 
            FROM n5_company_grants cg 
            JOIN n5_apps_grants ag ON cg.id_grant = ag.id_grant 
            WHERE cg.id_enterprise = ?
        `;
        const [rows] = await pool.query(query, [companyId]);
        res.json(rows);
    } catch (error) {
        console.error('Error en grants de empresa:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Guardar los permisos de una EMPRESA concreta
app.post('/api/companies/:companyId/grants', async (req, res) => {
    try {
        const { companyId } = req.params;
        const { appsIds, subappsIds } = req.body; // Arrays
        const idsAAgregar = await construirIdsGrants(appsIds, subappsIds);
        const connection = await pool.getConnection();
        await connection.beginTransaction();
        try {
            // Borrar todos los permisos actuales de la EMPRESA
            await connection.query('DELETE FROM n5_company_grants WHERE id_enterprise = ?', [companyId]);

            // Insertar los nuevos (si los hay)
            if (idsAAgregar.length > 0) {
                const valoresInsert = idsAAgregar.map(grantId => [companyId, grantId]);
                await connection.query(
                    'INSERT INTO n5_company_grants (id_enterprise, id_grant) VALUES ?',
                    [valoresInsert]
                );
            }
            await connection.commit();
            res.json({ success: true, message: 'Permisos de EMPRESA actualizados' });
        } catch (dbError) {
            await connection.rollback();
            throw dbError;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Error al guardar permisos de empresa', error);
        res.status(500).json({ error: 'Error interno del servidor' })
    }
});

// Arrancar el servidor
app.listen(port, () => {
    console.log(`Servidor Express arrancado en http://localhost:${port}`);
});
