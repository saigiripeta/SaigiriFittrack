
export interface BodyMeasurement {

  id?: string;

  date: string;

  weight: number;

  height: number;

  chest: number | null;

  waist: number | null;

  hips: number | null;

  shoulders: number | null;

  biceps: number | null;

  thigh: number | null;

  bmi: number;

  bodyFat: number | null;

  notes: string;

  createdAt?: unknown;

  updatedAt?: unknown;

}

export interface ProgressGoal {

  targetWeight: number;

}

export type ProgressPeriod =

  'week' |

  'month' |

  'year' |

  'all';

export type ProgressMetric =

  'weight' |

  'bmi' |

  'bodyFat' |

  'chest' |

  'waist' |

  'hips' |

  'shoulders' |

  'biceps' |

  'thigh';
