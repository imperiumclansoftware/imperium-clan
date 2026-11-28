import { TestBed } from '@angular/core/testing';
import { RichText } from './rich-text';

describe('RichText', () => {
  async function render(html: string): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(RichText);
    fixture.componentRef.setInput('html', html);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('affiche la mise en forme autorisée et ouvre les liens externes dans un nouvel onglet', async () => {
    const el = await render(
      '<h2>Titre</h2><p><strong>gras</strong> <a href="https://www.imperiumclan.fr">Conclave</a></p>',
    );
    expect(el.querySelector('h2')?.textContent).toBe('Titre');
    expect(el.querySelector('strong')?.textContent).toBe('gras');
    const link = el.querySelector('a');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toContain('noopener');
  });

  it('ne garde ni script, ni gestionnaire, ni lien javascript:', async () => {
    const el = await render(
      '<p onclick="alert(1)">texte<script>alert(1)</script><a href="javascript:alert(1)">piège</a></p>',
    );
    expect(el.querySelector('script')).toBeNull();
    expect(el.querySelector('[onclick]')).toBeNull();
    expect(
      [...el.querySelectorAll('a')].some((a) => a.getAttribute('href')?.includes('javascript:')),
    ).toBe(false);
    expect(el.textContent).toContain('texte');
  });

  it('n’affiche que les images envoyées sur le site', async () => {
    const own = 'api/media/content/0b9a3c1e-5d7f-4a2b-9c8d-1e2f3a4b5c6d.webp';
    const el = await render(
      `<figure><img src="${own}" alt="Le clan"></figure><figure><img src="https://evil.example/x.png" alt="pistage"></figure>`,
    );
    const images = [...el.querySelectorAll('img')].map((i) => i.getAttribute('src'));
    expect(images).toEqual([own]);
  });
});
