function calculateMaintenance(event) {
    event.preventDefault();

    const sex = document.querySelector('input[name="sex"]:checked').value;
    const weight = parseFloat(document.getElementById('weight').value);
    const height = parseFloat(document.getElementById('height').value);
    const age = parseFloat(document.getElementById('age').value);
    const activityMultiplier = parseFloat(document.getElementById('activity').value);

    let bmr = (10 * weight) + (6.25 * height) - (5 * age);

    if (sex === 'male') {
        bmr += 5;
    } else {
        bmr -= 161;
    }

    const tdee = bmr * activityMultiplier;

    document.getElementById('bmrValue').textContent = Math.round(bmr);
    document.getElementById('tdeeValue').textContent = Math.round(tdee);

    const result = document.getElementById('result');
    result.style.display = 'block';
    result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('dietForm').addEventListener('submit', calculateMaintenance);
});
