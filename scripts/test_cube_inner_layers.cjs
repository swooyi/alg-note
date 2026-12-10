const assert = require('node:assert/strict');

(async () => {
  const { FRAMES, cubeGeometry, identityState, parseNotation, applyTokens, invertTokens } = await import('../image-simulator-engine/src/cube-engine.js');
  const { cubeLayerMoves, cubeTurnAxis, cubeTurnAngle, rotateCubePoint } = await import('../image-simulator-engine/src/cube-simulator-model.js');
  for (const size of [2, 3, 4, 5, 6, 7]) {
    const initial = identityState(size);
    for (const face of 'RLUDFB') {
      const lower = face.toLowerCase();
      if (size === 2) assert.throws(() => parseNotation(lower, size));
      if (size === 3) assert.deepEqual(parseNotation(lower, size), parseNotation(`${face}w`, size));
      if (size < 6) assert.throws(() => parseNotation(`3${face}`, size));
      assert.throws(() => parseNotation(`3${lower}`, size));
      const moves = size >= 4 ? [lower, ...(size >= 6 ? [`3${face}`] : [])] : [];
      for (const move of moves) {
        for (const suffix of ['', "'", '2', "2'", "'2", '′']) {
          const tokens = parseNotation(move + suffix, size), token = tokens[0];
          assert.equal(tokens.length, 1);
          const result = applyTokens(initial, tokens, size);
          assert.notDeepEqual(result, initial);
          assert.deepEqual(applyTokens(result, invertTokens(tokens), size), initial);
          const depth = move === lower ? 1 : 2;
          const axis = FRAMES[face][0];
          assert.deepEqual(cubeTurnAxis(token.move), axis);
          for (const sticker of cubeGeometry(size)) {
            const expectedMoving = sticker.position.reduce((sum, value, i) => sum + value * axis[i], 0) === (size - 1) / 2 - depth;
            assert.equal(cubeLayerMoves(sticker.position, token.move, size), expectedMoving, `${size}/${move}/${sticker.id}`);
            if (!expectedMoving) {
              assert.equal(result[sticker.id], sticker.id, 'other layers stay fixed');
              continue;
            }
            const position = rotateCubePoint(sticker.position, axis, cubeTurnAngle(token));
            const normal = rotateCubePoint(sticker.normal, axis, cubeTurnAngle(token));
            const destination = cubeGeometry(size).find(s => s.position.every((v, i) => Math.abs(v - position[i]) < 1e-9) && s.normal.every((v, i) => Math.abs(v - normal[i]) < 1e-9));
            assert.equal(result[destination.id], sticker.id, 'animation endpoint matches sticker permutation');
          }
        }
        assert.deepEqual(applyTokens(initial, parseNotation(`${move} ${move} ${move} ${move}`, size), size), initial);
      }
      if (size >= 4) {
        assert.deepEqual(applyTokens(initial, parseNotation(`${face} ${lower}`, size), size), applyTokens(initial, parseNotation(`${face}w`, size), size));
      }
      if (size >= 6) {
        assert.deepEqual(applyTokens(initial, parseNotation(`${face}w 3${face}`, size), size), applyTokens(initial, parseNotation(`3${face}w`, size), size));
      }
    }
    assert.deepEqual(parseNotation("(R′ / U2')", size), parseNotation("R' U2", size));
  }
  console.log('Cube inner-layer notation, permutations and animation checks passed (2x2–7x7, all faces).');
})().catch(error => { console.error(error); process.exitCode = 1; });
