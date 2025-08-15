import express from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import cors from 'cors'
import dotenv from 'dotenv'
import fetch from 'node-fetch'
import sharp from 'sharp'
import { fileURLToPath } from 'url'
import { PrismaClient } from '@prisma/client'

dotenv.config()
const prisma = new PrismaClient()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use('/static', express.static(path.join(__dirname, 'public')))
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// ensure upload dir
const uploadDir = path.join(__dirname, 'uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
	destination: function (_req, _file, cb) {
		cb(null, uploadDir)
	},
	filename: function (_req, file, cb) {
		const unique = Date.now() + '-' + Math.round(Math.random() * 1e9)
		cb(null, unique + path.extname(file.originalname || '.jpg'))
	}
})
const upload = multer({ storage })

// Health
app.get('/api/health', (_req, res) => res.json({ ok: true }))

// Upload endpoint
app.post('/api/upload', upload.single('image'), async (req, res) => {
	try {
		if (!req.file) return res.status(400).json({ error: 'No file' })
		const imagePath = '/uploads/' + path.basename(req.file.path)
		const result = await analyzeImageAndPersist({ absolutePath: req.file.path, publicPath: imagePath, source: 'upload' })
		res.json(result)
	} catch (e) {
		console.error(e)
		res.status(500).json({ error: 'Upload failed' })
	}
})

// Camera endpoint - expects base64 image data
app.post('/api/camera', async (req, res) => {
	try {
		const { imageBase64 } = req.body || {}
		if (!imageBase64) return res.status(400).json({ error: 'Missing imageBase64' })
		const buffer = Buffer.from(imageBase64.replace(/^data:image\/\w+;base64,/, ''), 'base64')
		const filename = Date.now() + '-' + Math.round(Math.random() * 1e9) + '.jpg'
		const abs = path.join(uploadDir, filename)
		await sharp(buffer).jpeg({ quality: 90 }).toFile(abs)
		const imagePath = '/uploads/' + filename
		const result = await analyzeImageAndPersist({ absolutePath: abs, publicPath: imagePath, source: 'camera' })
		res.json(result)
	} catch (e) {
		console.error(e)
		res.status(500).json({ error: 'Camera capture failed' })
	}
})

async function analyzeImageAndPersist({ absolutePath, publicPath, source }) {
	// Resize to keep size moderate
	try {
		await sharp(absolutePath).resize(1024, 1024, { fit: 'inside' }).toFile(absolutePath + '.tmp')
		await fs.promises.rename(absolutePath + '.tmp', absolutePath)
	} catch {}

	const detector = await import('./lib/plantDetector.js')
	const { detectPlantAndProblems } = detector
	const detection = await detectPlantAndProblems(absolutePath)
	// Persist plant and problems
	let plantRecord = null
	if (detection.plant) {
		plantRecord = await prisma.plant.upsert({
			where: { scientific: detection.plant.scientific },
			create: { scientific: detection.plant.scientific, common: detection.plant.common || null },
			update: { common: detection.plant.common || null }
		})
		if (detection.plant.aliases && detection.plant.aliases.length) {
			for (const alias of detection.plant.aliases) {
				await prisma.plantAlias.upsert({
					where: { plantId_value: { plantId: plantRecord.id, value: alias } },
					create: { plantId: plantRecord.id, value: alias },
					update: {}
				})
			}
		}
	}
	const detectionRow = await prisma.detection.create({ data: { imagePath: publicPath, source, plantId: plantRecord?.id || null } })

	const createdProblems = []
	for (const p of detection.problems || []) {
		const problem = await prisma.problem.upsert({
			where: { key: p.key },
			create: { key: p.key, title: p.title, description: p.description || '', severity: p.severity || 1 },
			update: { title: p.title, description: p.description || '', severity: p.severity || 1 }
		})
		await prisma.detectionProblem.upsert({
			where: { detectionId_problemId: { detectionId: detectionRow.id, problemId: problem.id } },
			create: { detectionId: detectionRow.id, problemId: problem.id, confidence: p.confidence || 0 },
			update: { confidence: p.confidence || 0 }
		})
		if (plantRecord) {
			await prisma.plantProblem.upsert({
				where: { plantId_problemId: { plantId: plantRecord.id, problemId: problem.id } },
				create: { plantId: plantRecord.id, problemId: problem.id },
				update: {}
			})
		}
		createdProblems.push(problem)
	}

	return {
		image: publicPath,
		plant: plantRecord,
		problems: createdProblems,
	}
}

app.get('/api/detections', async (_req, res) => {
	const rows = await prisma.detection.findMany({
		orderBy: { identifiedAt: 'desc' },
		include: {
			plant: true,
			problems: { include: { problem: { include: { recommendations: true } } } }
		}
	})
	res.json(rows)
})

app.get('/', (_req, res) => {
	res.sendFile(path.join(__dirname, 'public', 'index.html'))
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log('Server started on http://localhost:' + PORT))