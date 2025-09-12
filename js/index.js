function showNav() {
	var headerUl = document.getElementById("headerUl");
	var burger = document.getElementById("burger");
	var body = document.getElementById("body");
	headerUl.classList.toggle("_mobile");
	body.classList.toggle("_overflow");
	burger.classList.toggle("_mobile");
}

function scrollToSection(id) {
	document.getElementById(id).scrollIntoView({
		behavior: "smooth",
	});
	headerUl.classList.toggle("_mobile");
	burger.classList.toggle("_mobile");
	body.classList.remove("_overflow");
}
