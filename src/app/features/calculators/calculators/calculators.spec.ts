import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Calculators } from './calculators';

describe('Calculators', () => {
  let component: Calculators;
  let fixture: ComponentFixture<Calculators>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Calculators],
    }).compileComponents();

    fixture = TestBed.createComponent(Calculators);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
