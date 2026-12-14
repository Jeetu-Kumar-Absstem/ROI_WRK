<?php
declare(strict_types=1);

function roi_escape(string|int|float $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

function roi_input(string $name, string $label, string|int|float $value, string $unit = '', string $type = 'number', string $step = 'any'): void
{
    echo '<label class="roi-field">';
    echo '<span class="roi-field__label">' . roi_escape($label) . '</span>';
    echo '<span class="roi-field__control">';
    echo '<input name="' . roi_escape($name) . '" type="' . roi_escape($type) . '" value="' . roi_escape($value) . '"';
    if ($type === 'number') {
        echo ' min="0" step="' . roi_escape($step) . '"';
    }
    echo ' data-input>'; 
    if ($unit !== '') {
        echo '<span class="roi-field__unit">' . roi_escape($unit) . '</span>';
    }
    echo '</span></label>';
}

function roi_select(string $name, string $label, string|int|float $selected, array $options): void
{
    echo '<label class="roi-field"><span class="roi-field__label">' . roi_escape($label) . '</span>';
    echo '<select name="' . roi_escape($name) . '" data-input>';
    foreach ($options as $value => $text) {
        $valueString = (string) $value;
        $isSelected = (string) $selected === $valueString ? ' selected' : '';
        echo '<option value="' . roi_escape($valueString) . '"' . $isSelected . '>' . roi_escape((string) $text) . '</option>';
    }
    echo '</select></label>';
}

function roi_section(string $title, string $description = ''): void
{
    echo '<div class="roi-form-section"><div><h3>' . roi_escape($title) . '</h3>';
    if ($description !== '') {
        echo '<p>' . roi_escape($description) . '</p>';
    }
    echo '</div></div>';
}

function roi_result_panel(string $title = 'Calculation results'): void
{
    echo '<section class="roi-result-panel" data-result-panel><div><h3>' . roi_escape($title) . '</h3>';
    echo '<p data-result-status>Inputs are ready. The calculation engine will be connected to this view next.</p></div>';
    echo '<div class="roi-metric-grid">';
    foreach (['Monthly cost', 'Annual cost', 'Annual savings', 'ROI / payback'] as $metric) {
        echo '<div class="roi-metric"><span>' . roi_escape($metric) . '</span><strong data-result="' . roi_escape($metric) . '">—</strong></div>';
    }
    echo '</div></section>';
}
