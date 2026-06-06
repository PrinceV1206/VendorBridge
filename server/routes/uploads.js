import { Router } from 'express';
import multer from 'multer';
import { prisma } from '../index.js';
import { authenticate } from '../middleware/auth.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const uploadsDir = join(__dirname, '..', '..', 'uploads');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = join(uploadsDir, req.body.entityType || 'general');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = file.originalname.split('.').pop();
    cb(null, `${uniqueSuffix}.${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/gif', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('File type not allowed'), false);
  },
});

const router = Router();
router.use(authenticate);

// POST /api/uploads
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const record = await prisma.upload.create({
      data: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        entityType: req.body.entityType || 'general',
        entityId: req.body.entityId || '',
        uploadedBy: req.user.id,
      }
    });

    res.status(201).json({
      ...record,
      url: `/uploads/${req.body.entityType || 'general'}/${req.file.filename}`,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/uploads?entityType=vendor&entityId=xxx
router.get('/', async (req, res) => {
  try {
    const { entityType, entityId } = req.query;
    let where = {};
    if (entityType) where.entityType = entityType;
    if (entityId) where.entityId = entityId;
    const uploads = await prisma.upload.findMany({ where, orderBy: { createdAt: 'desc' } });
    res.json(uploads.map(u => ({ ...u, url: `/uploads/${u.entityType}/${u.filename}` })));
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/uploads/:id
router.delete('/:id', async (req, res) => {
  try {
    const upload = await prisma.upload.findUnique({ where: { id: req.params.id } });
    if (!upload) return res.status(404).json({ error: 'File not found' });

    // Delete physical file
    const filePath = join(uploadsDir, upload.entityType, upload.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await prisma.upload.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
