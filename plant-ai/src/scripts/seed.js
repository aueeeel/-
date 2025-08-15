import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()

async function main(){
	const file = path.join(process.cwd(), 'prisma', 'seed', 'knowledge.json')
	const data = JSON.parse(await fs.promises.readFile(file, 'utf-8'))
	// Seed problems first
	for (const p of data.problems){
		await prisma.problem.upsert({
			where: { key: p.key },
			create: { key: p.key, title: p.title, description: p.description || '', severity: p.severity || 1 },
			update: { title: p.title, description: p.description || '', severity: p.severity || 1 }
		})
	}
	// Seed recommendations
	for (const rec of data.recommendations || []){
		const problem = await prisma.problem.findUnique({ where: { key: rec.problem } })
		if (!problem) continue
		const created = await prisma.recommendation.create({ data: { title: rec.title, content: rec.content || null, problemId: problem.id } })
		for (let i=0;i<(rec.steps||[]).length;i++){
			await prisma.recommendationStep.create({ data: { recommendationId: created.id, order: i, text: rec.steps[i] } })
		}
	}
	console.log('Seeded problems and recommendations')
}

main().then(()=>prisma.$disconnect()).catch(async (e)=>{console.error(e); await prisma.$disconnect(); process.exit(1)})