import fs from 'fs'
import path from 'path'

let cached = null

export async function loadKnowledgeBase() {
	if (cached) return cached
	const seedPath = path.join(process.cwd(), 'prisma', 'seed', 'knowledge.json')
	try {
		const content = await fs.promises.readFile(seedPath, 'utf-8')
		cached = JSON.parse(content)
		return cached
	} catch {
		cached = defaultKB()
		return cached
	}
}

function defaultKB() {
	return {
		plants: [
			{ scientific: 'Rosa rubiginosa', aliases: ['Rose'], problems: ['aphids','powdery_mildew'] },
			{ scientific: 'Solanum lycopersicum', aliases: ['Tomato'], problems: ['late_blight','nitrogen_def'] },
			{ scientific: 'Ficus elastica', aliases: ['Rubber plant'], problems: ['overwatering','spider_mites'] },
			{ scientific: 'Epipremnum aureum', aliases: ["Pothos","Devil's ivy"], problems: ['overwatering','chlorosis'] }
		],
		problems: [
			{ key: 'aphids', title: 'Aphids', description: 'Sap-sucking insects on new growth', severity: 2 },
			{ key: 'powdery_mildew', title: 'Powdery Mildew', description: 'White powder on leaves', severity: 3 },
			{ key: 'late_blight', title: 'Late Blight', description: 'Dark lesions and fruit rot', severity: 4 },
			{ key: 'nitrogen_def', title: 'Nitrogen Deficiency', description: 'Older leaves yellowing', severity: 2 },
			{ key: 'overwatering', title: 'Overwatering', description: 'Droopy leaves, soggy soil', severity: 2 },
			{ key: 'spider_mites', title: 'Spider Mites', description: 'Speckled leaves, webbing', severity: 3 },
			{ key: 'chlorosis', title: 'Chlorosis', description: 'Yellowing between veins', severity: 2 }
		],
		recommendations: []
	}
}