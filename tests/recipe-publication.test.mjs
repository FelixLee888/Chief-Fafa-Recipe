import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isPlaceholderInstructions,
  isUsableRecipeTitle,
  recipePublicationIssue
} from '../scripts/refresh_from_doc_ids.mjs';

test('platform and review-status labels are not recipe titles', () => {
  for (const title of [
    'Chief Fafa - Instagram',
    'Chief Fafa - Facebook',
    'Chief Fafa - Unverified Instagram recipe (Dghq4EekkDI)'
  ]) {
    assert.equal(isUsableRecipeTitle(title), false, title);
  }
  assert.equal(isUsableRecipeTitle('Chief Fafa - 電飯煲煮鷹嘴豆'), true);
});

test('empty Instagram notes do not enter the public recipe catalog', () => {
  assert.equal(isPlaceholderInstructions(['1. Not clearly detected from source.']), true);
  assert.equal(recipePublicationIssue({
    title: 'Instagram',
    ingredients: ['Not clearly detected from source.'],
    instructions: ['1. Not clearly detected from source.']
  }), 'recipe title is not identified');
  assert.equal(recipePublicationIssue({
    title: 'Unverified Instagram recipe (Dghq4EekkDI)',
    ingredients: ['Not clearly detected from source.'],
    instructions: ['1. Not clearly detected from source.']
  }), 'recipe title is not identified');
});

test('a real dish with recipe evidence remains publishable', () => {
  assert.equal(recipePublicationIssue({
    title: '電飯煲煮鷹嘴豆',
    ingredients: ['乾鷹嘴豆 200g', '水 630g'],
    instructions: ['Not clearly detected from source.']
  }), '');
  assert.equal(recipePublicationIssue({
    title: 'Cinnamon Apple Mochi',
    ingredients: [],
    instructions: ['Combine the ingredients.', 'Bake until set.']
  }), '');
  assert.equal(recipePublicationIssue({
    title: 'Cinnamon Apple Mochi',
    ingredients: ['Not clearly detected from source.'],
    instructions: ['Not clearly detected from source.']
  }), 'no verified ingredients or method');
});
