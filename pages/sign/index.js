var validateEmail = function (email) {
	const re =
		/^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
	return re.test(String(email).toLowerCase());
};

document.getElementById("form").addEventListener("submit", (event) => {
	event.preventDefault();
	if (!document.getElementById("name").value) {
		return alert("please fill name");
	}
	const email = document.getElementById("email").value;
	if (!validateEmail(email)) {
		return alert("please fill email");
	}
	const password = document.getElementById("password").value;
	if (!password) {
		return alert("please fill password");
	}
	fetch("/api/platform/create", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			name: document.getElementById("name").value,
			email: email,
			password: password,
		}),
	})
		.then((response) => response.json())
		.then((data) => {
			if (!data) return alert("Brand already registered");
			window.location.href =
				"https://" +
				data.domain +
				"/sign#submit=y&email=" +
				email +
				"&password=" +
				password;
		})
		.catch((error) => {
			console.error("Error:", error);
		});
});

var on_form_change = function () {
	if (!document.getElementById("name").value) {
		return document.getElementById("button").classList.add("disabled");
	}
	const email = document.getElementById("email").value;
	if (!validateEmail(email)) {
		return document.getElementById("button").classList.add("disabled");
	}
	const password = document.getElementById("password").value;
	if (!password) {
		return document.getElementById("button").classList.add("disabled");
	}
	document.getElementById("button").classList.remove("disabled");
};
document.getElementById("name").addEventListener("input", on_form_change);
document.getElementById("email").addEventListener("input", on_form_change);
document.getElementById("password").addEventListener("input", on_form_change);
