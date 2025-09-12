var selected;
function collapse(id) {
	if (selected == id) {
		return document
			.getElementById("collapse" + id)
			.classList.toggle("_active");
	}
	selected = id;
	var i = 0;
	while (i <= 20) {
		document.getElementById("collapse" + i).classList.remove("_active");
		i++;
	}
	document.getElementById("collapse" + id).classList.add("_active");
}
