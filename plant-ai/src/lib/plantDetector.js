import fs from 'fs'
import path from 'path'
import fetch from 'node-fetch'
import sharp from 'sharp'
import { loadKnowledgeBase } from './knowledgeBase.js'

const PLANT_ID_API_KEY = process.env.PLANT_ID_API_KEY || ''

export async function detectPlantAndProblems(absoluteImagePath) {
	const kb = await loadKnowledgeBase()
	if (PLANT_ID_API_KEY) {
		try {
			const res = await callPlantId(absoluteImagePath)
			if (res) {
				return mapPlantIdToResult(res, kb)
			}
		} catch (e) {
			console.error('Plant.id error, falling back to mock', e)
		}
	}
	return await mockDetect(absoluteImagePath, kb)
}

async function callPlantId(absoluteImagePath) {
	const imageBytes = await fs.promises.readFile(absoluteImagePath)
	const base64 = imageBytes.toString('base64')
	const body = {
		images: [base64],
		modifiers: ['similar_images'],
		plant_language: 'en',
		plant_details: ['common_names','url','wiki_description','taxonomy']
	}
	const resp = await fetch('https://api.plant.id/v2/identify', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Api-Key': PLANT_ID_API_KEY
		},
		body: JSON.stringify(body)
	})
	if (!resp.ok) throw new Error('Plant.id HTTP ' + resp.status)
	return await resp.json()
}

function mapPlantIdToResult(apiJson, kb) {
	const suggestion = (apiJson?.suggestions || [])[0]
	const plant = suggestion ? {
		scientific: suggestion.plant_name,
		common: (suggestion.plant_details?.common_names || [])[0] || null,
		aliases: suggestion.plant_details?.common_names || []
	} : null
	const problems = inferProblemsFromKB(plant, kb)
	return { plant, problems }
}

function inferProblemsFromKB(plant, kb) {
	if (!plant) return []
	const entry = kb.plants.find(p => p.scientific.toLowerCase() === plant.scientific.toLowerCase() || (p.aliases||[]).some(a => a.toLowerCase() === (plant.common||'').toLowerCase()))
	if (!entry) return []
	return entry.problems.map(key => kb.problems.find(pr => pr.key === key)).filter(Boolean).map(p => ({
		key: p.key,
		title: p.title,
		description: p.description,
		severity: p.severity,
		confidence: 0.7
	}))
}

async function mockDetect(absoluteImagePath, kb) {
	const filename = path.basename(absoluteImagePath).toLowerCase()
	let plant = null
	if (filename.includes('rose')) plant = { scientific: 'Rosa rubiginosa', common: 'Rose', aliases: ['Rose'] }
	else if (filename.includes('tomato')) plant = { scientific: 'Solanum lycopersicum', common: 'Tomato', aliases: ['Tomato'] }
	else if (filename.includes('ficus')) plant = { scientific: 'Ficus elastica', common: 'Rubber Plant', aliases: ['Rubber plant'] }
	else {
		// Simple hue-based guess: green dominant -> generic houseplant
		const stats = await averageColor(absoluteImagePath)
		if ((stats.g > stats.r) && (stats.g > stats.b)) {
			plant = { scientific: 'Epipremnum aureum', common: 'Pothos', aliases: ['Devil\'s ivy','Pothos'] }
		}
	}
	const problems = inferProblemsFromKB(plant, kb)
	return { plant, problems }
}

async function averageColor(p) {
	const { data, info } = await sharp(p).resize(50, 50, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true })
	let r = 0, g = 0, b = 0
	for (let i = 0; i < data.length; i += info.channels) {
		r += data[i]
		g += data[i+1]
		b += data[i+2]
	}
	const n = data.length / info.channels
	return { r: r/n, g: g/n, b: b/n }
}