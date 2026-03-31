let marked = []
const video = document.getElementById("video")

Promise.all([
  faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
  faceapi.nets.faceLandmark68Net.loadFromUri("/models"),
  faceapi.nets.faceRecognitionNet.loadFromUri("/models")
]).then(startVideo)

function startVideo() {
  navigator.mediaDevices.getUserMedia({ video: {} })
    .then(stream => video.srcObject = stream)
    .catch(err => console.error(err))
}

async function loadLabeledImages() {
  const labels = ["student1","student2"]

  return Promise.all(
    labels.map(async label => {

      const descriptions = []

      for (let i = 1; i <= 2; i++) {
        const img = await faceapi.fetchImage(`labeled_images/${label}/${i}.jpg`)
        const detections = await faceapi
         .detectSingleFace(img, new faceapi.TinyFaceDetectorOptions())
          .withFaceLandmarks()
          .withFaceDescriptor()

        descriptions.push(detections.descriptor)
      }

      return new faceapi.LabeledFaceDescriptors(label, descriptions)
    })
  )
}

video.addEventListener("loadedmetadata", async () => {

  const labeledFaceDescriptors = await loadLabeledImages()
  const faceMatcher = new faceapi.FaceMatcher(labeledFaceDescriptors)

  const canvas = faceapi.createCanvasFromMedia(video)
  document.querySelector(".container").append(canvas)

  const displaySize = {
  width: video.clientWidth,
  height: video.clientHeight
}
canvas.width = video.clientWidth
canvas.height = video.clientHeight

  faceapi.matchDimensions(canvas, displaySize)

  setInterval(async () => {

    const detections = await faceapi
      .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptors()

    const resizedDetections = faceapi.resizeResults(detections, displaySize)

    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height)

    const results = resizedDetections.map(d =>
      faceMatcher.findBestMatch(d.descriptor)
    )

    results.forEach((result, i) => {

  const name = result.label

  const box = resizedDetections[i].detection.box
  const drawBox = new faceapi.draw.DrawBox(box, { label: name })
  drawBox.draw(canvas)

  if(!marked.includes(name)){

    marked.push(name)
    document.getElementById("count").innerText = "Total Present: " + marked.length

    const table = document.getElementById("attendanceTable")

    const row = table.insertRow()

    row.insertCell(0).innerHTML = name
row.insertCell(1).innerHTML = new Date().toLocaleDateString()
row.insertCell(2).innerHTML = new Date().toLocaleTimeString()

  }

})

  }, 200)

})
function downloadCSV(){

  const table = document.getElementById("attendanceTable")
  let csv = []

  for(let i = 0; i < table.rows.length; i++){
    let row = []
    let cols = table.rows[i].cells

    for(let j = 0; j < cols.length; j++){
      row.push(cols[j].innerText)
    }

    csv.push(row.join(","))
  }

  const csvFile = new Blob([csv.join("\n")], {type:"text/csv"})

  const downloadLink = document.createElement("a")

  downloadLink.download = "attendance.csv"
  downloadLink.href = window.URL.createObjectURL(csvFile)

  downloadLink.style.display = "none"

  document.body.appendChild(downloadLink)

  downloadLink.click()
}
function clearAttendance(){

  const table = document.getElementById("attendanceTable")

  while(table.rows.length > 1){
    table.deleteRow(1)
  }

  marked = []

}