async function fetchJSON(url, opts){
	const r = await fetch(url, opts)
	if(!r.ok) throw new Error('HTTP '+r.status)
	return await r.json()
}

function el(tag, attrs={}, children=[]) {
	const e = document.createElement(tag)
	Object.entries(attrs).forEach(([k,v]) => {
		if (k === 'class') e.className = v
		else if (k === 'text') e.textContent = v
		else e.setAttribute(k, v)
	})
	children.forEach(c => e.appendChild(c))
	return e
}

function renderResult(container, data){
	container.innerHTML = ''
	if (data.image) container.appendChild(el('img', { src: data.image, class: 'preview' }))
	container.appendChild(el('h3', { text: data.plant ? (data.plant.common || data.plant.scientific) : 'Растение не распознано' }))
	if (data.plant && data.plant.scientific) {
		container.appendChild(el('div', { class: 'small', text: data.plant.scientific }))
	}
	const probs = el('div')
	;(data.problems || []).forEach(p => {
		probs.appendChild(el('div', { class:'problem' }, [
			el('div', { text: p.title + ' (S'+(p.severity||1)+')' }),
			el('div', { class: 'small', text: p.description || '' })
		]))
	})
	container.appendChild(probs)
}

async function loadHistory(){
	const history = document.getElementById('history')
	history.innerHTML = '<h2>История</h2>'
	try{
		const rows = await fetchJSON('/api/detections')
		rows.forEach(row => {
			const item = el('div', { class: 'problem' })
			const title = row.plant ? (row.plant.common || row.plant.scientific) : 'Unknown'
			item.appendChild(el('div', { text: title }))
			item.appendChild(el('div', { class: 'small', text: new Date(row.identifiedAt).toLocaleString() }))
			history.appendChild(item)
		})
	}catch(err){
		history.appendChild(el('div', { class:'small', text: 'Не удалось загрузить историю' }))
	}
}

window.addEventListener('DOMContentLoaded', () => {
	const uploadForm = document.getElementById('uploadForm')
	const resultBox = document.getElementById('result')
	uploadForm.addEventListener('submit', async (e) => {
		e.preventDefault()
		const fd = new FormData(uploadForm)
		const res = await fetch('/api/upload', { method:'POST', body: fd })
		const json = await res.json()
		resultBox.classList.remove('hidden')
		renderResult(resultBox, json)
		loadHistory()
	})

	const video = document.getElementById('video')
	const canvas = document.getElementById('canvas')
	document.getElementById('startCam').addEventListener('click', async () => {
		const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
		video.srcObject = stream
	})
	document.getElementById('shot').addEventListener('click', async () => {
		if (!video.srcObject) return
		const w = video.videoWidth
		const h = video.videoHeight
		canvas.width = w
		canvas.height = h
		const ctx = canvas.getContext('2d')
		ctx.drawImage(video, 0, 0, w, h)
		const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
		const json = await fetchJSON('/api/camera', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ imageBase64: dataUrl }) })
		resultBox.classList.remove('hidden')
		renderResult(resultBox, json)
		loadHistory()
	})

	loadHistory()
})