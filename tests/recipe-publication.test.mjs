import assert from 'node:assert/strict';
import test from 'node:test';
import {
  detectRecipeLanguage,
  isPlaceholderInstructions,
  isUsableRecipeTitle,
  recipePublicationIssue,
  sourceImageForDoc,
  summaryFromText
} from '../scripts/refresh_from_doc_ids.mjs';
import { buildRecipeHtml, buildRecipeRedirect, cleanSourceSummary, legacyRecipeSlugs, localizedRecipeContent, recipeVideoEmbed } from '../scripts/build-site.mjs';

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

test('Korean and French source recipes are not mistaken for English', () => {
  assert.equal(detectRecipeLanguage({
    title: '바삭한 김컵',
    summary: '김을 접어 바삭하게 굽습니다.',
    ingredients: ['김', '참기름']
  }), 'ko');
  assert.equal(detectRecipeLanguage({
    title: 'Crème brûlée de clémentine',
    summary: 'Une recette avec des clémentines, des jaunes d’œufs et de la crème.',
    ingredients: ['sucre', 'lait']
  }), 'fr');
});

test('untranslated English pages and promotional titles are rejected', () => {
  for (const title of ['Too much of a reward✨', 'Click here for the recipe🥕', 'ご褒美すぎる✨', 'robertwelchuk AD French onion soup']) {
    assert.equal(isUsableRecipeTitle(title), false, title);
  }
  assert.equal(recipePublicationIssue({
    title: '바삭한 김컵',
    ingredients: ['김'],
    instructions: ['김을 굽는다'],
    translations: { en: { title: '바삭한 김컵', summary: '김컵을 만들어요', ingredients: ['김'], instructions: ['김을 굽는다'] } }
  }), 'English recipe contains untranslated text');
  assert.equal(recipePublicationIssue({
    title: 'Black Sesame Cotton Sponge Cake',
    ingredients: ['70ml corn oil（玉米油油）'],
    instructions: ['Warm up the corn oil 将玉米油加至温热'],
    translations: { en: {
      title: 'Black Sesame Cotton Sponge Cake',
      summary: 'Soft black sesame sponge cake.',
      ingredients: ['70ml corn oil（玉米油油）'],
      instructions: ['Warm up the corn oil 将玉米油加至温热']
    } }
  }), '');
});

test('social engagement metrics are not a recipe summary', () => {
  const caption = '42K likes, 431 comments - julia_lmp12 on December 7, 2026: "Crème brûlée de clémentine with milk and sugar."';
  assert.equal(summaryFromText(`Recipe Summary:\nVideo recipe captured: Instagram.\n${caption}`),
    'Crème brûlée de clémentine with milk and sugar.');
  assert.equal(summaryFromText(`Recipe Summary:\nClementine crème brûlée served in the fruit.\nFood Image:\nVideo Description (from original source):\n${caption}`),
    'Clementine crème brûlée served in the fruit.');
});

test('published summaries omit social metrics and capture boilerplate', () => {
  assert.equal(cleanSourceSummary('42K likes, 431 comments - creator on December 7: Recipe'), '');
  assert.equal(cleanSourceSummary('Sponsor AD French onion soup: 60K likes, 522 comments - Recipe'), '');
  assert.equal(cleanSourceSummary('Video recipe captured: Instagram.'), '');
  assert.equal(localizedRecipeContent({ summary: '42K likes, 431 comments - Recipe' }, 'en').summary, '');
});

test('old clementine recipe links redirect after the title changes', () => {
  assert.deepEqual(legacyRecipeSlugs({
    googleDocUrl: 'https://docs.google.com/document/d/1D3dE2Kgio_JSN_9Imwqh9vc0UaVrCDkbbjmpJW4Bs2Y/edit'
  }), ['dans-un-salad']);
  assert.match(buildRecipeRedirect('en', 'creme-brulee-de-clementine'),
    /content="0; url=\/en\/recipes\/creme-brulee-de-clementine\.html"/);
  assert.deepEqual(legacyRecipeSlugs({
    googleDocUrl: 'https://docs.google.com/document/d/1-pTSvDb9Zjlpi_D-hhkuW5GqKDcpk18whL2peb6QSkk/edit'
  }), ['robertwelchuk-ad-french-onion-soup']);
});

test('source photos remain available when a Google Doc has no inline image', async () => {
  for (const docId of [
    '1oYbr6lUKTj_xN3pvfbv_umQoZUledLFAmYx4b8hrYB8',
    '1oaJ1ZSz25xq9DyNcr6AFKFgmtt7PUJB0MlN7WpocmWA'
  ]) {
    assert.equal(await sourceImageForDoc(docId), `/assets/recipe-images/${docId}-source.jpg`);
  }
  assert.equal(
    await sourceImageForDoc('1R0_Fx0FB_zdfr-3_iS_c6kGYtoJEl39fqHf9ctGNXcY'),
    '/assets/recipe-images/1R0_Fx0FB_zdfr-3_iS_c6kGYtoJEl39fqHf9ctGNXcY-source.jpg'
  );
  assert.equal(await sourceImageForDoc('missing-document'), '');
});

test('only recognized video sources receive an embed player', () => {
  assert.deepEqual(recipeVideoEmbed('https://www.instagram.com/reel/DPL3QcqkyM4/?igsh=abc'), {
    src: 'https://www.instagram.com/reel/DPL3QcqkyM4/embed/', portrait: true, externalOnly: false
  });
  assert.equal(recipeVideoEmbed('https://www.instagram.com/reel/DgIDpy5SWOJ/').externalOnly, true);
  assert.deepEqual(recipeVideoEmbed('https://www.youtube.com/watch?v=j4lKXjkUkp4'), {
    src: 'https://www.youtube-nocookie.com/embed/j4lKXjkUkp4', portrait: false
  });
  assert.deepEqual(recipeVideoEmbed('https://www.facebook.com/reel/1872624516703874/'), {
    src: 'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Freel%2F1872624516703874%2F&show_text=0', portrait: false
  });
  assert.deepEqual(recipeVideoEmbed('https://www.tiktok.com/@chef/video/1234567890123456789'), {
    src: 'https://www.tiktok.com/player/v1/1234567890123456789', portrait: true
  });
  assert.equal(recipeVideoEmbed('https://www.facebook.com/photo.php?fbid=1752115513587820'), null);
  assert.equal(recipeVideoEmbed('https://instagram.com.evil.test/reel/DgIDpy5SWOJ/'), null);
});

test('video details embed the original player while photo details show the image', () => {
  const recipe = {
    title: 'Mandarin Burrata Plate', slug: 'mandarin-burrata-plate', summary: 'Mandarin and burrata.',
    cuisine: 'Global', type: 'Appetizer', tags: [], ingredients: ['Mandarin'],
    instructions: ['Plate the fruit.'], notes: [], image: '/assets/recipe-images/mandarin.png',
    sourceUrl: 'https://www.instagram.com/reel/DPL3QcqkyM4/'
  };
  const videoHtml = buildRecipeHtml({ site: {}, recipe, locale: 'en' });
  assert.match(videoHtml, /<iframe src="https:\/\/www\.instagram\.com\/reel\/DPL3QcqkyM4\/embed\/"/);
  assert.doesNotMatch(videoHtml, /<figure class="recipe-hero-image">/);
  assert.match(videoHtml, /<meta property="og:image" content="\/assets\/recipe-images\/mandarin\.png">/);
  assert.match(videoHtml, /styles\.css\?v=20261213-2/);

  const restrictedHtml = buildRecipeHtml({ site: {}, recipe: {
    ...recipe, sourceUrl: 'https://www.instagram.com/reel/DgIDpy5SWOJ/'
  }, locale: 'en' });
  assert.doesNotMatch(restrictedHtml, /<iframe|<figure class="recipe-hero-image">/);
  assert.match(restrictedHtml, /Watch original video on Instagram/);

  const photoHtml = buildRecipeHtml({ site: {}, recipe: {
    ...recipe, sourceUrl: 'https://www.facebook.com/photo.php?fbid=1752115513587820'
  }, locale: 'en' });
  assert.doesNotMatch(photoHtml, /<iframe/);
  assert.match(photoHtml, /<figure class="recipe-hero-image">/);
});
