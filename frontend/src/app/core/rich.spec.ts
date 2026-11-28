import { isRichEmpty } from './rich';

describe('isRichEmpty', () => {
  it('considère vide un texte sans caractère visible ni image', () => {
    expect(isRichEmpty('')).toBe(true);
    expect(isRichEmpty(null)).toBe(true);
    expect(isRichEmpty('<p>  </p><p><br></p>')).toBe(true);
  });

  it('ne considère pas vide un texte ou une image seule', () => {
    expect(isRichEmpty('<p>Salut</p>')).toBe(false);
    expect(
      isRichEmpty(
        '<figure><img src="api/media/content/0b9a3c1e-5d7f-4a2b-9c8d-1e2f3a4b5c6d.png" alt=""></figure>',
      ),
    ).toBe(false);
  });
});
