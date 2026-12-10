import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { MiCuentaDialogComponent } from './mi-cuenta-dialog.component';

export interface AdminNavItem {
  label: string;
  route: string;
  icon:
    | 'dashboard'
    | 'reportes'
    | 'emprendimientos'
    | 'resenas'
    | 'categorias'
    | 'documentos'
    | 'usuarios';
}

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MiCuentaDialogComponent],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayoutComponent implements AfterViewInit, OnDestroy {
  private readonly authService = inject(AuthService);

  private readonly mobileDrawer = viewChild<ElementRef<HTMLDialogElement>>('mobileDrawer');
  private readonly drawerScroller = viewChild<ElementRef<HTMLDivElement>>('drawerScroller');
  private readonly drawerSheet = viewChild<ElementRef<HTMLElement>>('drawerSheet');
  private readonly miCuentaDialog = viewChild.required(MiCuentaDialogComponent);

  protected readonly currentUser = this.authService.currentUser;
  protected readonly drawerOpen = signal(false);

  protected readonly displayName = computed(() => {
    const user = this.currentUser();
    if (!user) {
      return 'Administrador';
    }
    return `${user.nombres} ${user.apellidos}`.trim();
  });

  protected readonly userInitials = computed(() => {
    const user = this.currentUser();
    if (!user) {
      return 'AD';
    }
    const first = user.nombres.charAt(0) ?? '';
    const last = user.apellidos.charAt(0) ?? '';
    return `${first}${last}`.toUpperCase() || 'AD';
  });

  protected readonly navItems: readonly AdminNavItem[] = [
    { label: 'Dashboard', route: '/dashboard', icon: 'dashboard' },
    { label: 'Reportes', route: '/reportes', icon: 'reportes' },
    { label: 'Emprendimientos', route: '/emprendimientos', icon: 'emprendimientos' },
    { label: 'Reseñas', route: '/resenas', icon: 'resenas' },
    { label: 'Categorías', route: '/categorias', icon: 'categorias' },
    { label: 'Documentos Legales', route: '/documentos-legales', icon: 'documentos' },
    { label: 'Usuarios', route: '/usuarios', icon: 'usuarios' },
  ];

  private intersectionObserver: IntersectionObserver | null = null;
  private scrollFallbackListener: (() => void) | null = null;

  ngAfterViewInit(): void {
    const drawer = this.mobileDrawer()?.nativeElement;
    const scroller = this.drawerScroller()?.nativeElement;
    const sheet = this.drawerSheet()?.nativeElement;

    if (!drawer || !scroller || !sheet || typeof window === 'undefined') {
      return;
    }

    const visibleThreshold = 1 / Math.max(window.innerWidth, 1);

    this.intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) {
          return;
        }
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          this.drawerOpen.set(false);
        } else if (entry.intersectionRatio === 1 && drawer.open) {
          this.drawerOpen.set(true);
        }
      },
      { root: drawer, threshold: [visibleThreshold, 1] },
    );
    this.intersectionObserver.observe(sheet);

    if (typeof CSS !== 'undefined' && !CSS.supports('animation-timeline: scroll()')) {
      this.scrollFallbackListener = () => {
        const width = sheet.offsetWidth || 1;
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
        drawer.style.setProperty('--drawer-backdrop', String(ratio));
      };
      scroller.addEventListener('scroll', this.scrollFallbackListener, { passive: true });
    }
  }

  ngOnDestroy(): void {
    this.intersectionObserver?.disconnect();
    const scroller = this.drawerScroller()?.nativeElement;
    if (scroller && this.scrollFallbackListener) {
      scroller.removeEventListener('scroll', this.scrollFallbackListener);
    }
  }

  protected async openDrawer(): Promise<void> {
    const drawer = this.mobileDrawer()?.nativeElement;
    const scroller = this.drawerScroller()?.nativeElement;
    if (!drawer || !scroller || drawer.open) {
      return;
    }

    drawer.showModal();

    if (typeof CSS !== 'undefined' && !CSS.supports('scroll-initial-target', 'nearest')) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
    }

    scroller.scrollTo({ left: 0, behavior: 'auto' });
  }

  protected closeDrawer(): void {
    const drawer = this.mobileDrawer()?.nativeElement;
    const scroller = this.drawerScroller()?.nativeElement;
    if (!drawer || !scroller || !drawer.open) {
      return;
    }
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
  }

  protected onDrawerClick(event: MouseEvent): void {
    const sheet = this.drawerSheet()?.nativeElement;
    if (sheet && !sheet.contains(event.target as Node)) {
      this.closeDrawer();
    }
  }

  protected onDrawerCancel(event: Event): void {
    if (event.cancelable) {
      event.preventDefault();
      this.closeDrawer();
    }
  }

  protected openMiCuenta(): void {
    this.miCuentaDialog().open();
  }

  protected logout(): void {
    this.authService.logout();
  }
}
