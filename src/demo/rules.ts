/**
 * The rules the demo's Adminium plays, as `manifest.json` declares them.
 * Written by `npm run demo-rules`; do not edit by hand.
 */
// prettier-ignore
export const MANIFEST_RULES = {
  "stamps": {
    "settings": {
      "reviews_public_since": {
        "set": "now",
        "on": {
          "column": "reviews_public",
          "values": [
            true
          ]
        }
      },
      "set_up_at": {
        "set": "now",
        "on": "create"
      }
    },
    "room_closures": {
      "set_by": {
        "set": "user-name",
        "on": "create"
      },
      "created_at": {
        "set": "now",
        "on": "create"
      }
    },
    "customers": {
      "created_at": {
        "set": "now",
        "on": "create"
      }
    },
    "stays": {
      "channel": {
        "set": {
          "byOrigin": {
            "public": "online",
            "staff": "desk"
          }
        },
        "on": "create",
        "strict": true
      },
      "room_basis": {
        "set": {
          "copy": "room_vat_in"
        },
        "on": {
          "columns": [
            "arrive",
            "depart",
            "room_type_id"
          ]
        }
      },
      "cancel_by": {
        "set": {
          "moment": {
            "column": "arrive",
            "time": {
              "table": "settings",
              "column": "arrive_from"
            },
            "minus": {
              "days": {
                "table": "settings",
                "column": "cancel_days"
              }
            }
          }
        },
        "on": {
          "columns": [
            "arrive"
          ]
        }
      },
      "dates_set_at": {
        "set": "now",
        "on": {
          "columns": [
            "arrive",
            "depart"
          ]
        }
      },
      "arrive_at": {
        "set": {
          "moment": {
            "column": "arrive",
            "time": {
              "table": "settings",
              "column": "arrive_from"
            }
          }
        },
        "on": {
          "columns": [
            "arrive"
          ]
        }
      },
      "created_at": {
        "set": "now",
        "on": "create"
      },
      "checked_in_at": {
        "set": "now",
        "on": {
          "column": "status",
          "values": [
            "in_house"
          ]
        }
      },
      "checked_in_by": {
        "set": "user-name",
        "on": {
          "column": "status",
          "values": [
            "in_house"
          ]
        }
      },
      "checked_out_at": {
        "set": "now",
        "on": {
          "column": "status",
          "values": [
            "departed"
          ]
        }
      },
      "checked_out_by": {
        "set": "user-name",
        "on": {
          "column": "status",
          "values": [
            "departed"
          ]
        }
      },
      "cancelled_at": {
        "set": "now",
        "on": {
          "column": "status",
          "values": [
            "cancelled"
          ]
        }
      },
      "cancelled_by": {
        "set": {
          "byOrigin": {
            "public": "guest",
            "staff": "user-name"
          }
        },
        "on": {
          "column": "status",
          "values": [
            "cancelled"
          ]
        }
      },
      "no_show_marked_at": {
        "set": "now",
        "on": {
          "column": "status",
          "values": [
            "no_show"
          ]
        },
        "clearOnBack": true
      },
      "review_ask_from": {
        "set": "now",
        "on": "create",
        "strict": true
      }
    },
    "stay_extras": {
      "added_at": {
        "set": "now",
        "on": "create"
      }
    },
    "stay_codes": {
      "created_at": {
        "set": "now",
        "on": "create"
      }
    },
    "charges": {
      "charged_on": {
        "set": "today",
        "on": "create"
      },
      "recorded_by": {
        "set": "user-name",
        "on": "create"
      },
      "voided_at": {
        "set": "now",
        "on": {
          "column": "voided",
          "values": [
            true
          ]
        }
      },
      "voided_by": {
        "set": "user-name",
        "on": {
          "column": "voided",
          "values": [
            true
          ]
        }
      }
    },
    "stay_credits": {
      "recorded_by": {
        "set": "user-name",
        "on": "create"
      },
      "created_at": {
        "set": "now",
        "on": "create"
      },
      "voided_at": {
        "set": "now",
        "on": {
          "column": "voided",
          "values": [
            true
          ]
        }
      },
      "voided_by": {
        "set": "user-name",
        "on": {
          "column": "voided",
          "values": [
            true
          ]
        }
      }
    },
    "payments": {
      "paid_on": {
        "set": "today",
        "on": "create"
      },
      "recorded_at": {
        "set": "now",
        "on": "create"
      },
      "recorded_by": {
        "set": "user-name",
        "on": "create"
      },
      "voided_at": {
        "set": "now",
        "on": {
          "column": "voided",
          "values": [
            true
          ]
        }
      },
      "voided_by": {
        "set": "user-name",
        "on": {
          "column": "voided",
          "values": [
            true
          ]
        }
      }
    },
    "messages": {
      "created_at": {
        "set": "now",
        "on": "create"
      }
    }
  },
  "enums": {
    "settings": {
      "skin": [
        "house",
        "editorial",
        "soft",
        "postcard"
      ],
      "heading_face": [
        "manrope",
        "system",
        "serif",
        "rounded",
        "fraunces",
        "libre-franklin",
        "nunito",
        "pacifico",
        "young-serif",
        "karla"
      ],
      "text_face": [
        "manrope",
        "system",
        "serif",
        "rounded",
        "fraunces",
        "libre-franklin",
        "nunito",
        "pacifico",
        "young-serif",
        "karla"
      ],
      "shape": [
        "square",
        "soft",
        "round"
      ],
      "pay_at_booking": [
        "none",
        "optional",
        "required"
      ],
      "pay_how_much": [
        "one_night",
        "whole_stay"
      ],
      "reviews_publish": [
        "check",
        "hold",
        "open"
      ],
      "tax_mode": [
        "included",
        "added"
      ]
    },
    "house_notes": {},
    "room_types": {},
    "room_type_features": {},
    "rooms": {
      "status": [
        "ready",
        "occupied",
        "cleaning"
      ]
    },
    "room_closures": {},
    "rate_rules": {},
    "extras": {
      "per": [
        "person_night",
        "night",
        "stay"
      ]
    },
    "charge_items": {},
    "customers": {},
    "stays": {
      "status": [
        "pending_payment",
        "booked",
        "in_house",
        "departed",
        "cancelled",
        "no_show"
      ],
      "channel": [
        "online",
        "desk"
      ],
      "cancel_code": [
        "self",
        "guest_asked",
        "house",
        "unpaid"
      ],
      "pay_part": [
        "one_night",
        "whole_stay"
      ]
    },
    "stay_extras": {
      "state": [
        "on",
        "off"
      ],
      "per": [
        "person_night",
        "night",
        "stay"
      ]
    },
    "stay_codes": {},
    "charges": {},
    "stay_credits": {
      "reason": [
        "left_early",
        "missed"
      ]
    },
    "payments": {
      "kind": [
        "taken",
        "given_back"
      ],
      "method": [
        "card",
        "cash",
        "transfer",
        "gift_card",
        "online"
      ],
      "refund_state": [
        "asked",
        "pending",
        "done",
        "not-sent"
      ]
    },
    "messages": {
      "kind": [
        "stay-made",
        "stay-made-desk",
        "stay-cancelled-self",
        "stay-cancelled-self-late",
        "stay-cancelled-desk",
        "stay-cancelled-desk-late",
        "stay-cancelled-house",
        "stay-no-show",
        "stay-dates-changed",
        "stay-new-link",
        "stay-folio",
        "stay-folio-owing",
        "stay-made-pay",
        "stay-folio-owing-pay",
        "stay-arriving",
        "stay-arriving-text",
        "stay-dates-changed-text",
        "review-request",
        "review-reminder"
      ],
      "status": [
        "queued",
        "sent",
        "failed",
        "skipped"
      ],
      "skip_reason": [
        "overtaken",
        "paid",
        "void",
        "no-longer-needed",
        "by-hand"
      ]
    }
  },
  "capacity": {
    "stays": [
      {
        "kind": "night",
        "from": "arrive",
        "to": "depart",
        "countWhere": {
          "column": "status",
          "values": [
            "pending_payment",
            "booked",
            "in_house"
          ]
        },
        "pool": {
          "via": "room_type_id",
          "count": {
            "table": "rooms",
            "column": "room_type_id",
            "outOfService": {
              "table": "room_closures",
              "room": "room_id",
              "from": "from_date",
              "to": "to_date",
              "active": "active"
            }
          },
          "fits": {
            "column": "sleeps"
          },
          "given": {
            "via": "room_id",
            "column": "room_type_id"
          }
        },
        "nights": {
          "min": 1,
          "max": {
            "table": "settings",
            "column": "max_nights"
          },
          "minByArrival": {
            "sat": 2
          },
          "aheadDays": {
            "table": "settings",
            "column": "ahead_days"
          }
        },
        "arrived": {
          "states": [
            "in_house"
          ]
        }
      },
      {
        "kind": "night",
        "from": "arrive",
        "to": "depart",
        "countWhere": {
          "column": "status",
          "values": [
            "pending_payment",
            "booked",
            "in_house"
          ]
        },
        "pool": {
          "via": "room_id",
          "size": 1,
          "outOfService": {
            "table": "room_closures",
            "room": "room_id",
            "from": "from_date",
            "to": "to_date",
            "active": "active"
          }
        },
        "arrived": {
          "states": [
            "in_house"
          ]
        }
      }
    ],
    "stay_extras": {
      "kind": "night",
      "from": {
        "via": "stay_id",
        "column": "arrive"
      },
      "to": {
        "via": "stay_id",
        "column": "depart"
      },
      "countWhere": [
        {
          "column": "state",
          "values": [
            "on"
          ]
        },
        {
          "column": "status",
          "values": [
            "pending_payment",
            "booked",
            "in_house"
          ],
          "via": "stay_id"
        }
      ],
      "pool": {
        "via": "extra_id",
        "size": {
          "column": "spaces"
        }
      },
      "arrived": {
        "states": [
          "in_house"
        ],
        "via": "stay_id"
      }
    }
  },
  "states": {
    "rooms": {
      "column": "status",
      "initial": "ready",
      "moves": {
        "ready": [
          "cleaning",
          {
            "to": "occupied",
            "roles": [
              "manager"
            ]
          }
        ],
        "cleaning": [
          "ready"
        ],
        "occupied": [
          {
            "to": "cleaning",
            "roles": [
              "manager"
            ]
          }
        ]
      }
    },
    "stays": {
      "column": "status",
      "initial": "booked",
      "starts": [
        "pending_payment"
      ],
      "strict": true,
      "moves": {
        "pending_payment": [
          {
            "to": "booked",
            "roles": [
              "manager"
            ]
          },
          {
            "to": "cancelled",
            "requires": {
              "where": [
                {
                  "column": "cancel_code",
                  "isNull": false
                }
              ]
            }
          }
        ],
        "booked": [
          {
            "to": "in_house",
            "requires": {
              "where": [
                {
                  "column": "room_id",
                  "isNull": false
                }
              ],
              "linked": [
                {
                  "via": "room_id",
                  "where": [
                    {
                      "column": "status",
                      "eq": "ready"
                    }
                  ]
                }
              ],
              "time": {
                "after": {
                  "column": "arrive",
                  "time": "00:00"
                }
              }
            }
          },
          {
            "to": "cancelled",
            "requires": {
              "where": [
                {
                  "column": "cancel_code",
                  "isNull": false
                }
              ]
            }
          },
          {
            "to": "no_show",
            "requires": {
              "time": {
                "after": {
                  "column": "arrive",
                  "time": {
                    "column": "arrival_time"
                  },
                  "or": [
                    {
                      "column": "arrive",
                      "time": {
                        "table": "settings",
                        "column": "arrive_from"
                      }
                    }
                  ]
                }
              }
            }
          }
        ],
        "in_house": [
          {
            "to": "departed",
            "requires": {
              "where": [
                {
                  "column": "balance",
                  "lte": 0
                }
              ]
            }
          },
          {
            "to": "booked",
            "roles": [
              "manager"
            ]
          }
        ],
        "no_show": [
          {
            "to": "booked",
            "undo": true,
            "requires": {
              "time": {
                "before": {
                  "column": "depart",
                  "time": {
                    "table": "settings",
                    "column": "leave_by"
                  }
                }
              }
            }
          },
          {
            "to": "in_house",
            "requires": {
              "where": [
                {
                  "column": "room_id",
                  "isNull": false
                }
              ],
              "linked": [
                {
                  "via": "room_id",
                  "where": [
                    {
                      "column": "status",
                      "eq": "ready"
                    }
                  ]
                }
              ],
              "time": {
                "before": {
                  "column": "depart",
                  "time": {
                    "table": "settings",
                    "column": "leave_by"
                  }
                }
              }
            }
          }
        ]
      },
      "lock": {
        "when": [
          "departed",
          "cancelled"
        ],
        "except": [
          "link_stopped",
          "language",
          "bill_to",
          "folio_sent_at"
        ]
      },
      "children": {
        "stay_extras": {
          "via": "stay_id",
          "parentIn": [
            "pending_payment",
            "booked",
            "in_house"
          ]
        },
        "stay_codes": {
          "via": "stay_id",
          "parentIn": [
            "pending_payment",
            "booked",
            "in_house"
          ]
        },
        "charges": {
          "via": "stay_id",
          "createIn": [
            "booked",
            "in_house"
          ],
          "changeIn": [
            "pending_payment",
            "booked",
            "in_house",
            "departed",
            "cancelled",
            "no_show"
          ]
        },
        "stay_credits": {
          "via": "stay_id",
          "createIn": [
            "in_house",
            "no_show"
          ],
          "changeIn": [
            "pending_payment",
            "booked",
            "in_house",
            "departed",
            "cancelled",
            "no_show"
          ]
        }
      },
      "late": [
        {
          "to": "cancelled",
          "from": [
            "booked"
          ],
          "moment": {
            "column": "cancel_by"
          },
          "within": {
            "minutes": 0
          },
          "mode": "flag",
          "flag": "late_cancel"
        }
      ],
      "timed": [
        {
          "from": "booked",
          "to": "no_show",
          "at": {
            "column": "expect_by",
            "time": {
              "table": "settings",
              "column": "no_show_at"
            },
            "plus": {
              "days": 1
            },
            "or": [
              {
                "column": "arrive",
                "time": {
                  "table": "settings",
                  "column": "no_show_at"
                },
                "plus": {
                  "days": 1
                }
              }
            ]
          }
        },
        {
          "from": "pending_payment",
          "to": "cancelled",
          "at": {
            "column": "created_at",
            "plus": {
              "minutes": {
                "table": "settings",
                "column": "pay_hold_minutes"
              }
            }
          },
          "set": {
            "cancel_code": "unpaid",
            "pay_lapsed": true
          },
          "waitsForPayment": true
        }
      ],
      "effects": [
        {
          "on": {
            "to": "in_house"
          },
          "via": "room_id",
          "set": {
            "status": "occupied"
          }
        },
        {
          "on": {
            "to": "departed"
          },
          "via": "room_id",
          "set": {
            "status": "cleaning"
          }
        },
        {
          "on": {
            "change": "room_id",
            "in": [
              "in_house"
            ]
          },
          "old": {
            "set": {
              "status": "cleaning"
            }
          },
          "new": {
            "set": {
              "status": "occupied"
            }
          }
        }
      ]
    }
  },
  "publicAccess": [
    {
      "table": "customers",
      "methods": [
        "GET",
        "PATCH"
      ],
      "select": [
        "first_name",
        "last_name",
        "email"
      ],
      "writable": [
        "first_name",
        "last_name"
      ],
      "claim": {
        "verify": "email-link",
        "email": "email"
      },
      "humanCheck": true,
      "forget": {
        "columns": [
          "email",
          "first_name",
          "last_name",
          "opt_in"
        ],
        "stamp": "forgotten_at",
        "links": true
      }
    },
    {
      "table": "stays",
      "methods": [
        "GET",
        "PATCH"
      ],
      "level": "verified",
      "claimedBy": {
        "table": "customers",
        "column": "customer_id"
      },
      "select": [
        "id",
        "ref",
        "status",
        "room_type_id",
        "room_id",
        "arrive",
        "depart",
        "guests",
        "nights",
        "first_name",
        "last_name",
        "email",
        "mobile",
        "arrival_time",
        "note",
        "language",
        "room_total",
        "extras_total",
        "charges_total",
        "credits_total",
        "discount",
        "room_discount",
        "subtotal",
        "tax_rate",
        "tax_label",
        "vat_in_prices",
        "vat_fix",
        "tax",
        "total",
        "paid",
        "balance",
        "cancel_by",
        "created_at",
        "checked_in_at",
        "checked_out_at",
        "cancelled_at",
        "no_show_marked_at",
        "pay_now",
        "deposit",
        "pay_due",
        "paid_online",
        "refunded_online",
        "pay_lapsed"
      ],
      "writable": [
        "arrival_time",
        "status",
        "cancel_code"
      ],
      "writableValues": {
        "status": [
          "cancelled"
        ],
        "arrival_time": [
          "15:00",
          "16:00",
          "17:00",
          "18:00",
          "19:00",
          "20:00",
          "21:00",
          "22:00",
          "22:30"
        ],
        "cancel_code": [
          "self"
        ]
      },
      "writableWhen": {
        "status": [
          "booked"
        ],
        "arrive": {
          "before": {
            "time": {
              "table": "settings",
              "column": "arrive_from"
            }
          }
        }
      },
      "newLink": {
        "column": "link_token",
        "kind": "stay-new-link"
      }
    },
    {
      "table": "stays",
      "methods": [
        "PATCH"
      ],
      "level": "verified",
      "claimedBy": {
        "table": "customers",
        "column": "customer_id"
      },
      "select": [
        "id",
        "ref",
        "status",
        "room_type_id",
        "room_id",
        "arrive",
        "depart",
        "guests",
        "nights",
        "first_name",
        "last_name",
        "email",
        "mobile",
        "arrival_time",
        "note",
        "language",
        "room_total",
        "extras_total",
        "charges_total",
        "credits_total",
        "discount",
        "room_discount",
        "subtotal",
        "tax_rate",
        "tax_label",
        "vat_in_prices",
        "vat_fix",
        "tax",
        "total",
        "paid",
        "balance",
        "cancel_by",
        "created_at",
        "checked_in_at",
        "checked_out_at",
        "cancelled_at",
        "no_show_marked_at",
        "pay_now",
        "deposit",
        "pay_due",
        "paid_online",
        "refunded_online",
        "pay_lapsed"
      ],
      "writable": [
        "arrive",
        "depart",
        "legal_version"
      ],
      "writableWhen": {
        "status": [
          "booked"
        ],
        "cancel_by": {
          "before": {}
        }
      },
      "dryRun": true,
      "expect": "total"
    },
    {
      "table": "stay_extras",
      "methods": [
        "GET",
        "POST"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "extra_id",
        "state",
        "label",
        "each",
        "per",
        "nights",
        "guests",
        "amount",
        "discount"
      ],
      "writable": [
        "stay_id",
        "extra_id"
      ],
      "writableWhen": {
        "stay_id": {
          "before": {
            "column": "arrive",
            "time": {
              "table": "settings",
              "column": "arrive_from"
            }
          }
        }
      }
    },
    {
      "table": "stay_extras",
      "methods": [
        "PATCH"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "extra_id",
        "state",
        "label",
        "each",
        "per",
        "nights",
        "guests",
        "amount",
        "discount"
      ],
      "writable": [
        "state"
      ],
      "writableValues": {
        "state": [
          "on",
          "off"
        ]
      },
      "writableWhen": {
        "stay_id": {
          "before": {
            "column": "arrive",
            "time": {
              "table": "settings",
              "column": "arrive_from"
            }
          }
        }
      }
    },
    {
      "table": "charges",
      "methods": [
        "GET"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "label",
        "amount",
        "note",
        "charged_on",
        "voided"
      ]
    },
    {
      "table": "stay_credits",
      "methods": [
        "GET"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "reason",
        "from_date",
        "to_date",
        "nights",
        "amount",
        "voided"
      ]
    },
    {
      "table": "payments",
      "methods": [
        "GET"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "kind",
        "amount",
        "method",
        "paid_on",
        "voided",
        "card_last4"
      ]
    },
    {
      "table": "room_types",
      "methods": [
        "GET"
      ],
      "select": [
        "id",
        "code",
        "name",
        "blurb",
        "description",
        "sleeps",
        "base_rate",
        "color",
        "icon",
        "position"
      ],
      "filters": [
        {
          "column": "active",
          "op": "eq",
          "value": true
        }
      ],
      "counted": "Room types"
    },
    {
      "table": "room_type_features",
      "methods": [
        "GET"
      ],
      "select": [
        "id",
        "room_type_id",
        "feature",
        "icon",
        "position"
      ]
    },
    {
      "table": "rooms",
      "methods": [
        "GET"
      ],
      "select": [
        "id",
        "number",
        "floor",
        "room_type_id"
      ]
    },
    {
      "table": "extras",
      "methods": [
        "GET"
      ],
      "select": [
        "id",
        "code",
        "label",
        "short",
        "how",
        "icon",
        "amount",
        "per",
        "spaces",
        "position"
      ],
      "filters": [
        {
          "column": "active",
          "op": "eq",
          "value": true
        }
      ]
    },
    {
      "table": "settings",
      "methods": [
        "GET"
      ],
      "select": [
        "name",
        "address",
        "town",
        "phone",
        "email",
        "since",
        "about",
        "finding",
        "morning",
        "directions_train",
        "directions_car",
        "directions_foot",
        "breakfast_hours",
        "late_arrival_note",
        "logo",
        "tagline",
        "accent",
        "accent_dark",
        "skin",
        "accent_2",
        "accent_2_dark",
        "page_bg",
        "page_bg_dark",
        "surface_bg",
        "surface_bg_dark",
        "heading_face",
        "text_face",
        "shape",
        "home_sections",
        "announcement_on",
        "announcement_text",
        "announcement_link",
        "announcement_link_label",
        "footer_contact",
        "footer_links",
        "reviews_on",
        "reviews_public",
        "review_link",
        "reviews_publish",
        "tax_rate",
        "tax_label",
        "arrive_from",
        "leave_by",
        "late_until",
        "cancel_days",
        "max_nights",
        "ahead_days",
        "guest_emails_on",
        "pay_at_booking",
        "pay_how_much",
        "pay_hold_minutes",
        "auto_refund",
        "home_country",
        "sells_eu",
        "eu_on",
        "vat_in_prices"
      ],
      "pictures": [
        "logo"
      ],
      "everySurface": true
    },
    {
      "table": "house_notes",
      "methods": [
        "GET"
      ],
      "select": [
        "id",
        "icon",
        "text",
        "position"
      ]
    },
    {
      "table": "stays",
      "kind": "availability",
      "methods": [
        "GET"
      ],
      "showLeft": {
        "below": 5
      }
    },
    {
      "table": "stay_extras",
      "kind": "availability",
      "methods": [
        "GET"
      ],
      "showLeft": {
        "below": 3
      }
    },
    {
      "table": "stays",
      "methods": [
        "POST"
      ],
      "humanCheck": true,
      "level": "verified",
      "select": [
        "id",
        "ref",
        "status",
        "room_type_id",
        "room_id",
        "arrive",
        "depart",
        "guests",
        "nights",
        "arrival_time",
        "language",
        "room_total",
        "extras_total",
        "charges_total",
        "credits_total",
        "discount",
        "room_discount",
        "subtotal",
        "tax_rate",
        "tax_label",
        "vat_in_prices",
        "vat_fix",
        "tax",
        "total",
        "paid",
        "balance",
        "cancel_by",
        "created_at",
        "checked_in_at",
        "checked_out_at",
        "cancelled_at",
        "no_show_marked_at",
        "pay_now",
        "deposit",
        "pay_due",
        "paid_online",
        "refunded_online",
        "pay_lapsed"
      ],
      "writable": [
        "room_type_id",
        "arrive",
        "depart",
        "guests",
        "first_name",
        "last_name",
        "email",
        "mobile",
        "arrival_time",
        "note",
        "language",
        "client_key",
        "opt_in",
        "texts_ok",
        "offers_ok",
        "no_review_request",
        "legal_version"
      ],
      "requires": [
        "first_name",
        "last_name",
        "email"
      ],
      "claimedBy": {
        "table": "customers",
        "column": "customer_id",
        "optional": true
      },
      "identity": {
        "table": "customers",
        "email": "email",
        "link": "customer_id",
        "fill": {
          "first_name": "first_name",
          "last_name": "last_name",
          "language": "language",
          "mobile": "mobile"
        }
      },
      "consent": {
        "column": "opt_in",
        "purpose": "newsletter",
        "wording": {
          "version": 1,
          "text": {
            "en-US": "Email me news and offers from {hotel}\nEvery email has a link to stop them.",
            "de-DE": "Schicken Sie mir Neuigkeiten und Angebote von {hotel} per E-Mail\nJede E-Mail enthält einen Link, mit dem Sie sie abbestellen können.",
            "fr-FR": "M'envoyer par e-mail les nouvelles et les offres de {hotel}\nChaque e-mail contient un lien pour ne plus les recevoir.",
            "da-DK": "Send mig nyheder og tilbud fra {hotel} på mail\nHver mail har et link, så du kan stoppe dem.",
            "cs-CZ": "Chci dostávat e-mailem novinky a nabídky od {hotel}\nKaždý e-mail obsahuje odkaz, kterým je můžete odhlásit.",
            "ar-EG": "راسلوني بالبريد الإلكتروني بأخبار {hotel} وعروضه\nكل رسالة فيها رابط لإيقاف هذه الرسائل.",
            "zh-CN": "通过邮件给我发送{hotel}的消息和优惠\n每封邮件都附有停止接收的链接。",
            "zh-TW": "以電子郵件寄送{hotel}的消息與優惠給我\n每封郵件都附有停止接收的連結。"
          }
        }
      },
      "textConsent": [
        {
          "column": "texts_ok",
          "phone": "mobile",
          "class": "service",
          "wording": {
            "version": 1,
            "text": {
              "en-US": "Text me about my stay\nYour arrival details, and if your dates change.\nOptional. You can stop at any time; each text tells you how.",
              "de-DE": "SMS zu meinem Aufenthalt\nIhre Anreisedetails und Änderungen Ihrer Daten.\nFreiwillig. Sie können jederzeit abbestellen; jede SMS sagt Ihnen, wie.",
              "fr-FR": "M'envoyer des SMS au sujet de mon séjour\nLes détails de votre arrivée, et tout changement de vos dates.\nFacultatif. Vous pouvez arrêter à tout moment ; chaque SMS vous indique comment.",
              "da-DK": "Send mig sms'er om mit ophold\nDetaljer om din ankomst, og hvis dine datoer ændres.\nFrivilligt. Du kan stoppe når som helst; hver sms fortæller dig hvordan.",
              "cs-CZ": "Posílejte mi SMS o mém pobytu\nPodrobnosti o příjezdu a změny termínu.\nNepovinné. Kdykoli můžete přestat; každá SMS vám řekne jak.",
              "ar-EG": "أرسلوا لي رسائل نصية عن إقامتي\nتفاصيل وصولك، وأي تغيير في مواعيدك.\nاختياري. يمكنك الإيقاف في أي وقت، وكل رسالة توضح لك الطريقة.",
              "zh-CN": "通过短信告知我住宿信息\n您的入住信息，以及日期变更通知。\n可选。您可随时退订，每条短信都会说明退订方式。",
              "zh-TW": "以簡訊通知我住宿資訊\n您的入住資訊，以及日期異動通知。\n可選。您可隨時退訂，每則簡訊都會說明退訂方式。"
            }
          }
        },
        {
          "column": "offers_ok",
          "phone": "mobile",
          "class": "marketing",
          "wording": {
            "version": 1,
            "text": {
              "en-US": "Text me offers from {hotel}\nOptional. You can stop at any time; each text tells you how.",
              "de-DE": "Angebote von {hotel} per SMS\nFreiwillig. Sie können jederzeit abbestellen; jede SMS sagt Ihnen, wie.",
              "fr-FR": "M'envoyer par SMS les offres de {hotel}\nFacultatif. Vous pouvez arrêter à tout moment ; chaque SMS vous indique comment.",
              "da-DK": "Send mig tilbud fra {hotel} på sms\nFrivilligt. Du kan stoppe når som helst; hver sms fortæller dig hvordan.",
              "cs-CZ": "Posílejte mi SMS s nabídkami od {hotel}\nNepovinné. Kdykoli můžete přestat; každá SMS vám řekne jak.",
              "ar-EG": "أرسلوا لي عروض {hotel} برسائل نصية\nاختياري. يمكنك الإيقاف في أي وقت، وكل رسالة توضح لك الطريقة.",
              "zh-CN": "通过短信向我发送{hotel}的优惠\n可选。您可随时退订，每条短信都会说明退订方式。",
              "zh-TW": "以簡訊傳送{hotel}的優惠給我\n可選。您可隨時退訂，每則簡訊都會說明退訂方式。"
            }
          }
        }
      ],
      "shareLink": "link_token",
      "agrees": [
        {
          "column": "guests",
          "lte": {
            "via": "room_type_id",
            "column": "sleeps"
          }
        },
        {
          "column": "guests",
          "lte": {
            "via": "room_id",
            "column": "sleeps"
          }
        }
      ],
      "anonymous": {
        "perValue": {
          "columns": [
            "email"
          ],
          "n": 10
        },
        "perKeyHour": 300,
        "perIpHour": 10,
        "plainText": [
          "first_name",
          "last_name"
        ]
      },
      "children": {
        "stay_extras": {
          "via": "stay_id",
          "writable": [
            "extra_id"
          ],
          "select": [
            "id",
            "extra_id",
            "state",
            "label",
            "each",
            "per",
            "nights",
            "guests",
            "amount",
            "discount"
          ],
          "max": 8
        },
        "stay_codes": {
          "via": "stay_id",
          "writable": [
            "typed"
          ],
          "select": [
            "id"
          ],
          "max": 12
        }
      },
      "dryRun": true,
      "expect": "total",
      "clientKey": "client_key",
      "requireSetting": [
        {
          "table": "settings",
          "column": "pay_at_booking",
          "in": [
            "none",
            "optional"
          ]
        }
      ]
    },
    {
      "table": "stays",
      "key": "link",
      "methods": [
        "GET",
        "PATCH"
      ],
      "select": [
        "id",
        "ref",
        "status",
        "room_type_id",
        "room_id",
        "arrive",
        "depart",
        "guests",
        "nights",
        "first_name",
        "last_name",
        "email",
        "mobile",
        "arrival_time",
        "note",
        "language",
        "room_total",
        "extras_total",
        "charges_total",
        "credits_total",
        "discount",
        "room_discount",
        "subtotal",
        "tax_rate",
        "tax_label",
        "vat_in_prices",
        "vat_fix",
        "tax",
        "total",
        "paid",
        "balance",
        "cancel_by",
        "created_at",
        "checked_in_at",
        "checked_out_at",
        "cancelled_at",
        "no_show_marked_at",
        "pay_now",
        "deposit",
        "pay_due",
        "paid_online",
        "refunded_online",
        "pay_lapsed"
      ],
      "claim": {
        "by": "token",
        "column": "link_token",
        "stopped": "link_stopped",
        "own": true,
        "address": "email"
      },
      "writable": [
        "arrival_time",
        "status",
        "cancel_code"
      ],
      "writableValues": {
        "status": [
          "cancelled"
        ],
        "arrival_time": [
          "15:00",
          "16:00",
          "17:00",
          "18:00",
          "19:00",
          "20:00",
          "21:00",
          "22:00",
          "22:30"
        ],
        "cancel_code": [
          "self"
        ]
      },
      "writableWhen": {
        "status": [
          "booked"
        ],
        "arrive": {
          "before": {
            "time": {
              "table": "settings",
              "column": "arrive_from"
            }
          }
        }
      }
    },
    {
      "table": "stay_extras",
      "key": "link",
      "methods": [
        "GET",
        "POST"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "extra_id",
        "state",
        "label",
        "each",
        "per",
        "nights",
        "guests",
        "amount",
        "discount"
      ],
      "writable": [
        "stay_id",
        "extra_id"
      ],
      "writableWhen": {
        "stay_id": {
          "before": {
            "column": "arrive",
            "time": {
              "table": "settings",
              "column": "arrive_from"
            }
          }
        }
      }
    },
    {
      "table": "stay_extras",
      "key": "link",
      "methods": [
        "PATCH"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "extra_id",
        "state",
        "label",
        "each",
        "per",
        "nights",
        "guests",
        "amount",
        "discount"
      ],
      "writable": [
        "state"
      ],
      "writableValues": {
        "state": [
          "on",
          "off"
        ]
      },
      "writableWhen": {
        "stay_id": {
          "before": {
            "column": "arrive",
            "time": {
              "table": "settings",
              "column": "arrive_from"
            }
          }
        }
      }
    },
    {
      "table": "charges",
      "key": "link",
      "methods": [
        "GET"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "label",
        "amount",
        "note",
        "charged_on",
        "voided"
      ]
    },
    {
      "table": "stay_credits",
      "key": "link",
      "methods": [
        "GET"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "reason",
        "from_date",
        "to_date",
        "nights",
        "amount",
        "voided"
      ]
    },
    {
      "table": "payments",
      "key": "link",
      "methods": [
        "GET"
      ],
      "level": "verified",
      "visibleWith": {
        "table": "stays",
        "via": "stay_id"
      },
      "select": [
        "id",
        "stay_id",
        "kind",
        "amount",
        "method",
        "paid_on",
        "voided",
        "card_last4"
      ]
    },
    {
      "table": "extras",
      "methods": [
        "GET"
      ],
      "select": [
        "id",
        "code",
        "label",
        "short",
        "how",
        "icon",
        "amount",
        "per",
        "spaces",
        "position"
      ],
      "filters": [
        {
          "column": "active",
          "op": "eq",
          "value": true
        }
      ],
      "key": "link"
    },
    {
      "table": "stays",
      "methods": [
        "POST"
      ],
      "humanCheck": true,
      "level": "verified",
      "select": [
        "id",
        "ref",
        "status",
        "room_type_id",
        "room_id",
        "arrive",
        "depart",
        "guests",
        "nights",
        "arrival_time",
        "language",
        "room_total",
        "extras_total",
        "charges_total",
        "credits_total",
        "discount",
        "room_discount",
        "subtotal",
        "tax_rate",
        "tax_label",
        "vat_in_prices",
        "vat_fix",
        "tax",
        "total",
        "paid",
        "balance",
        "cancel_by",
        "created_at",
        "checked_in_at",
        "checked_out_at",
        "cancelled_at",
        "no_show_marked_at",
        "pay_now",
        "deposit",
        "pay_due",
        "paid_online",
        "refunded_online",
        "pay_lapsed"
      ],
      "writable": [
        "room_type_id",
        "arrive",
        "depart",
        "guests",
        "first_name",
        "last_name",
        "email",
        "mobile",
        "arrival_time",
        "note",
        "language",
        "client_key",
        "opt_in",
        "texts_ok",
        "offers_ok",
        "no_review_request",
        "legal_version"
      ],
      "requires": [
        "first_name",
        "last_name",
        "email"
      ],
      "claimedBy": {
        "table": "customers",
        "column": "customer_id",
        "optional": true
      },
      "identity": {
        "table": "customers",
        "email": "email",
        "link": "customer_id",
        "fill": {
          "first_name": "first_name",
          "last_name": "last_name",
          "language": "language",
          "mobile": "mobile"
        }
      },
      "consent": {
        "column": "opt_in",
        "purpose": "newsletter",
        "wording": {
          "version": 1,
          "text": {
            "en-US": "Email me news and offers from {hotel}\nEvery email has a link to stop them.",
            "de-DE": "Schicken Sie mir Neuigkeiten und Angebote von {hotel} per E-Mail\nJede E-Mail enthält einen Link, mit dem Sie sie abbestellen können.",
            "fr-FR": "M'envoyer par e-mail les nouvelles et les offres de {hotel}\nChaque e-mail contient un lien pour ne plus les recevoir.",
            "da-DK": "Send mig nyheder og tilbud fra {hotel} på mail\nHver mail har et link, så du kan stoppe dem.",
            "cs-CZ": "Chci dostávat e-mailem novinky a nabídky od {hotel}\nKaždý e-mail obsahuje odkaz, kterým je můžete odhlásit.",
            "ar-EG": "راسلوني بالبريد الإلكتروني بأخبار {hotel} وعروضه\nكل رسالة فيها رابط لإيقاف هذه الرسائل.",
            "zh-CN": "通过邮件给我发送{hotel}的消息和优惠\n每封邮件都附有停止接收的链接。",
            "zh-TW": "以電子郵件寄送{hotel}的消息與優惠給我\n每封郵件都附有停止接收的連結。"
          }
        }
      },
      "textConsent": [
        {
          "column": "texts_ok",
          "phone": "mobile",
          "class": "service",
          "wording": {
            "version": 1,
            "text": {
              "en-US": "Text me about my stay\nYour arrival details, and if your dates change.\nOptional. You can stop at any time; each text tells you how.",
              "de-DE": "SMS zu meinem Aufenthalt\nIhre Anreisedetails und Änderungen Ihrer Daten.\nFreiwillig. Sie können jederzeit abbestellen; jede SMS sagt Ihnen, wie.",
              "fr-FR": "M'envoyer des SMS au sujet de mon séjour\nLes détails de votre arrivée, et tout changement de vos dates.\nFacultatif. Vous pouvez arrêter à tout moment ; chaque SMS vous indique comment.",
              "da-DK": "Send mig sms'er om mit ophold\nDetaljer om din ankomst, og hvis dine datoer ændres.\nFrivilligt. Du kan stoppe når som helst; hver sms fortæller dig hvordan.",
              "cs-CZ": "Posílejte mi SMS o mém pobytu\nPodrobnosti o příjezdu a změny termínu.\nNepovinné. Kdykoli můžete přestat; každá SMS vám řekne jak.",
              "ar-EG": "أرسلوا لي رسائل نصية عن إقامتي\nتفاصيل وصولك، وأي تغيير في مواعيدك.\nاختياري. يمكنك الإيقاف في أي وقت، وكل رسالة توضح لك الطريقة.",
              "zh-CN": "通过短信告知我住宿信息\n您的入住信息，以及日期变更通知。\n可选。您可随时退订，每条短信都会说明退订方式。",
              "zh-TW": "以簡訊通知我住宿資訊\n您的入住資訊，以及日期異動通知。\n可選。您可隨時退訂，每則簡訊都會說明退訂方式。"
            }
          }
        },
        {
          "column": "offers_ok",
          "phone": "mobile",
          "class": "marketing",
          "wording": {
            "version": 1,
            "text": {
              "en-US": "Text me offers from {hotel}\nOptional. You can stop at any time; each text tells you how.",
              "de-DE": "Angebote von {hotel} per SMS\nFreiwillig. Sie können jederzeit abbestellen; jede SMS sagt Ihnen, wie.",
              "fr-FR": "M'envoyer par SMS les offres de {hotel}\nFacultatif. Vous pouvez arrêter à tout moment ; chaque SMS vous indique comment.",
              "da-DK": "Send mig tilbud fra {hotel} på sms\nFrivilligt. Du kan stoppe når som helst; hver sms fortæller dig hvordan.",
              "cs-CZ": "Posílejte mi SMS s nabídkami od {hotel}\nNepovinné. Kdykoli můžete přestat; každá SMS vám řekne jak.",
              "ar-EG": "أرسلوا لي عروض {hotel} برسائل نصية\nاختياري. يمكنك الإيقاف في أي وقت، وكل رسالة توضح لك الطريقة.",
              "zh-CN": "通过短信向我发送{hotel}的优惠\n可选。您可随时退订，每条短信都会说明退订方式。",
              "zh-TW": "以簡訊傳送{hotel}的優惠給我\n可選。您可隨時退訂，每則簡訊都會說明退訂方式。"
            }
          }
        }
      ],
      "shareLink": "link_token",
      "agrees": [
        {
          "column": "guests",
          "lte": {
            "via": "room_type_id",
            "column": "sleeps"
          }
        },
        {
          "column": "guests",
          "lte": {
            "via": "room_id",
            "column": "sleeps"
          }
        }
      ],
      "anonymous": {
        "perValue": {
          "columns": [
            "email"
          ],
          "n": 10
        },
        "perKeyHour": 300,
        "perIpHour": 10,
        "plainText": [
          "first_name",
          "last_name"
        ]
      },
      "children": {
        "stay_extras": {
          "via": "stay_id",
          "writable": [
            "extra_id"
          ],
          "select": [
            "id",
            "extra_id",
            "state",
            "label",
            "each",
            "per",
            "nights",
            "guests",
            "amount",
            "discount"
          ],
          "max": 8
        },
        "stay_codes": {
          "via": "stay_id",
          "writable": [
            "typed"
          ],
          "select": [
            "id"
          ],
          "max": 12
        }
      },
      "dryRun": true,
      "expect": "total",
      "clientKey": "client_key",
      "defaults": {
        "pay_now": true
      },
      "pay": true,
      "requireSetting": [
        {
          "table": "settings",
          "column": "pay_at_booking",
          "in": [
            "optional"
          ]
        }
      ],
      "requirePayments": "on"
    },
    {
      "table": "stays",
      "methods": [
        "POST"
      ],
      "humanCheck": true,
      "level": "verified",
      "select": [
        "id",
        "ref",
        "status",
        "room_type_id",
        "room_id",
        "arrive",
        "depart",
        "guests",
        "nights",
        "arrival_time",
        "language",
        "room_total",
        "extras_total",
        "charges_total",
        "credits_total",
        "discount",
        "room_discount",
        "subtotal",
        "tax_rate",
        "tax_label",
        "vat_in_prices",
        "vat_fix",
        "tax",
        "total",
        "paid",
        "balance",
        "cancel_by",
        "created_at",
        "checked_in_at",
        "checked_out_at",
        "cancelled_at",
        "no_show_marked_at",
        "pay_now",
        "deposit",
        "pay_due",
        "paid_online",
        "refunded_online",
        "pay_lapsed"
      ],
      "writable": [
        "room_type_id",
        "arrive",
        "depart",
        "guests",
        "first_name",
        "last_name",
        "email",
        "mobile",
        "arrival_time",
        "note",
        "language",
        "client_key",
        "opt_in",
        "texts_ok",
        "offers_ok",
        "no_review_request",
        "legal_version"
      ],
      "requires": [
        "first_name",
        "last_name",
        "email"
      ],
      "claimedBy": {
        "table": "customers",
        "column": "customer_id",
        "optional": true
      },
      "identity": {
        "table": "customers",
        "email": "email",
        "link": "customer_id",
        "fill": {
          "first_name": "first_name",
          "last_name": "last_name",
          "language": "language",
          "mobile": "mobile"
        }
      },
      "consent": {
        "column": "opt_in",
        "purpose": "newsletter",
        "wording": {
          "version": 1,
          "text": {
            "en-US": "Email me news and offers from {hotel}\nEvery email has a link to stop them.",
            "de-DE": "Schicken Sie mir Neuigkeiten und Angebote von {hotel} per E-Mail\nJede E-Mail enthält einen Link, mit dem Sie sie abbestellen können.",
            "fr-FR": "M'envoyer par e-mail les nouvelles et les offres de {hotel}\nChaque e-mail contient un lien pour ne plus les recevoir.",
            "da-DK": "Send mig nyheder og tilbud fra {hotel} på mail\nHver mail har et link, så du kan stoppe dem.",
            "cs-CZ": "Chci dostávat e-mailem novinky a nabídky od {hotel}\nKaždý e-mail obsahuje odkaz, kterým je můžete odhlásit.",
            "ar-EG": "راسلوني بالبريد الإلكتروني بأخبار {hotel} وعروضه\nكل رسالة فيها رابط لإيقاف هذه الرسائل.",
            "zh-CN": "通过邮件给我发送{hotel}的消息和优惠\n每封邮件都附有停止接收的链接。",
            "zh-TW": "以電子郵件寄送{hotel}的消息與優惠給我\n每封郵件都附有停止接收的連結。"
          }
        }
      },
      "textConsent": [
        {
          "column": "texts_ok",
          "phone": "mobile",
          "class": "service",
          "wording": {
            "version": 1,
            "text": {
              "en-US": "Text me about my stay\nYour arrival details, and if your dates change.\nOptional. You can stop at any time; each text tells you how.",
              "de-DE": "SMS zu meinem Aufenthalt\nIhre Anreisedetails und Änderungen Ihrer Daten.\nFreiwillig. Sie können jederzeit abbestellen; jede SMS sagt Ihnen, wie.",
              "fr-FR": "M'envoyer des SMS au sujet de mon séjour\nLes détails de votre arrivée, et tout changement de vos dates.\nFacultatif. Vous pouvez arrêter à tout moment ; chaque SMS vous indique comment.",
              "da-DK": "Send mig sms'er om mit ophold\nDetaljer om din ankomst, og hvis dine datoer ændres.\nFrivilligt. Du kan stoppe når som helst; hver sms fortæller dig hvordan.",
              "cs-CZ": "Posílejte mi SMS o mém pobytu\nPodrobnosti o příjezdu a změny termínu.\nNepovinné. Kdykoli můžete přestat; každá SMS vám řekne jak.",
              "ar-EG": "أرسلوا لي رسائل نصية عن إقامتي\nتفاصيل وصولك، وأي تغيير في مواعيدك.\nاختياري. يمكنك الإيقاف في أي وقت، وكل رسالة توضح لك الطريقة.",
              "zh-CN": "通过短信告知我住宿信息\n您的入住信息，以及日期变更通知。\n可选。您可随时退订，每条短信都会说明退订方式。",
              "zh-TW": "以簡訊通知我住宿資訊\n您的入住資訊，以及日期異動通知。\n可選。您可隨時退訂，每則簡訊都會說明退訂方式。"
            }
          }
        },
        {
          "column": "offers_ok",
          "phone": "mobile",
          "class": "marketing",
          "wording": {
            "version": 1,
            "text": {
              "en-US": "Text me offers from {hotel}\nOptional. You can stop at any time; each text tells you how.",
              "de-DE": "Angebote von {hotel} per SMS\nFreiwillig. Sie können jederzeit abbestellen; jede SMS sagt Ihnen, wie.",
              "fr-FR": "M'envoyer par SMS les offres de {hotel}\nFacultatif. Vous pouvez arrêter à tout moment ; chaque SMS vous indique comment.",
              "da-DK": "Send mig tilbud fra {hotel} på sms\nFrivilligt. Du kan stoppe når som helst; hver sms fortæller dig hvordan.",
              "cs-CZ": "Posílejte mi SMS s nabídkami od {hotel}\nNepovinné. Kdykoli můžete přestat; každá SMS vám řekne jak.",
              "ar-EG": "أرسلوا لي عروض {hotel} برسائل نصية\nاختياري. يمكنك الإيقاف في أي وقت، وكل رسالة توضح لك الطريقة.",
              "zh-CN": "通过短信向我发送{hotel}的优惠\n可选。您可随时退订，每条短信都会说明退订方式。",
              "zh-TW": "以簡訊傳送{hotel}的優惠給我\n可選。您可隨時退訂，每則簡訊都會說明退訂方式。"
            }
          }
        }
      ],
      "shareLink": "link_token",
      "agrees": [
        {
          "column": "guests",
          "lte": {
            "via": "room_type_id",
            "column": "sleeps"
          }
        },
        {
          "column": "guests",
          "lte": {
            "via": "room_id",
            "column": "sleeps"
          }
        }
      ],
      "anonymous": {
        "perValue": {
          "columns": [
            "email"
          ],
          "n": 10
        },
        "perKeyHour": 300,
        "perIpHour": 10,
        "plainText": [
          "first_name",
          "last_name"
        ]
      },
      "children": {
        "stay_extras": {
          "via": "stay_id",
          "writable": [
            "extra_id"
          ],
          "select": [
            "id",
            "extra_id",
            "state",
            "label",
            "each",
            "per",
            "nights",
            "guests",
            "amount",
            "discount"
          ],
          "max": 8
        },
        "stay_codes": {
          "via": "stay_id",
          "writable": [
            "typed"
          ],
          "select": [
            "id"
          ],
          "max": 12
        }
      },
      "dryRun": true,
      "expect": "total",
      "clientKey": "client_key",
      "defaults": {
        "status": "pending_payment",
        "pay_now": true
      },
      "pay": true,
      "requireSetting": [
        {
          "table": "settings",
          "column": "pay_at_booking",
          "in": [
            "required"
          ]
        }
      ],
      "requirePayments": "on"
    },
    {
      "table": "stays",
      "methods": [
        "POST"
      ],
      "humanCheck": true,
      "level": "verified",
      "select": [
        "id",
        "ref",
        "status",
        "room_type_id",
        "room_id",
        "arrive",
        "depart",
        "guests",
        "nights",
        "arrival_time",
        "language",
        "room_total",
        "extras_total",
        "charges_total",
        "credits_total",
        "discount",
        "room_discount",
        "subtotal",
        "tax_rate",
        "tax_label",
        "vat_in_prices",
        "vat_fix",
        "tax",
        "total",
        "paid",
        "balance",
        "cancel_by",
        "created_at",
        "checked_in_at",
        "checked_out_at",
        "cancelled_at",
        "no_show_marked_at",
        "pay_now",
        "deposit",
        "pay_due",
        "paid_online",
        "refunded_online",
        "pay_lapsed"
      ],
      "writable": [
        "room_type_id",
        "arrive",
        "depart",
        "guests",
        "first_name",
        "last_name",
        "email",
        "mobile",
        "arrival_time",
        "note",
        "language",
        "client_key",
        "opt_in",
        "texts_ok",
        "offers_ok",
        "no_review_request",
        "legal_version"
      ],
      "requires": [
        "first_name",
        "last_name",
        "email"
      ],
      "claimedBy": {
        "table": "customers",
        "column": "customer_id",
        "optional": true
      },
      "identity": {
        "table": "customers",
        "email": "email",
        "link": "customer_id",
        "fill": {
          "first_name": "first_name",
          "last_name": "last_name",
          "language": "language",
          "mobile": "mobile"
        }
      },
      "consent": {
        "column": "opt_in",
        "purpose": "newsletter",
        "wording": {
          "version": 1,
          "text": {
            "en-US": "Email me news and offers from {hotel}\nEvery email has a link to stop them.",
            "de-DE": "Schicken Sie mir Neuigkeiten und Angebote von {hotel} per E-Mail\nJede E-Mail enthält einen Link, mit dem Sie sie abbestellen können.",
            "fr-FR": "M'envoyer par e-mail les nouvelles et les offres de {hotel}\nChaque e-mail contient un lien pour ne plus les recevoir.",
            "da-DK": "Send mig nyheder og tilbud fra {hotel} på mail\nHver mail har et link, så du kan stoppe dem.",
            "cs-CZ": "Chci dostávat e-mailem novinky a nabídky od {hotel}\nKaždý e-mail obsahuje odkaz, kterým je můžete odhlásit.",
            "ar-EG": "راسلوني بالبريد الإلكتروني بأخبار {hotel} وعروضه\nكل رسالة فيها رابط لإيقاف هذه الرسائل.",
            "zh-CN": "通过邮件给我发送{hotel}的消息和优惠\n每封邮件都附有停止接收的链接。",
            "zh-TW": "以電子郵件寄送{hotel}的消息與優惠給我\n每封郵件都附有停止接收的連結。"
          }
        }
      },
      "textConsent": [
        {
          "column": "texts_ok",
          "phone": "mobile",
          "class": "service",
          "wording": {
            "version": 1,
            "text": {
              "en-US": "Text me about my stay\nYour arrival details, and if your dates change.\nOptional. You can stop at any time; each text tells you how.",
              "de-DE": "SMS zu meinem Aufenthalt\nIhre Anreisedetails und Änderungen Ihrer Daten.\nFreiwillig. Sie können jederzeit abbestellen; jede SMS sagt Ihnen, wie.",
              "fr-FR": "M'envoyer des SMS au sujet de mon séjour\nLes détails de votre arrivée, et tout changement de vos dates.\nFacultatif. Vous pouvez arrêter à tout moment ; chaque SMS vous indique comment.",
              "da-DK": "Send mig sms'er om mit ophold\nDetaljer om din ankomst, og hvis dine datoer ændres.\nFrivilligt. Du kan stoppe når som helst; hver sms fortæller dig hvordan.",
              "cs-CZ": "Posílejte mi SMS o mém pobytu\nPodrobnosti o příjezdu a změny termínu.\nNepovinné. Kdykoli můžete přestat; každá SMS vám řekne jak.",
              "ar-EG": "أرسلوا لي رسائل نصية عن إقامتي\nتفاصيل وصولك، وأي تغيير في مواعيدك.\nاختياري. يمكنك الإيقاف في أي وقت، وكل رسالة توضح لك الطريقة.",
              "zh-CN": "通过短信告知我住宿信息\n您的入住信息，以及日期变更通知。\n可选。您可随时退订，每条短信都会说明退订方式。",
              "zh-TW": "以簡訊通知我住宿資訊\n您的入住資訊，以及日期異動通知。\n可選。您可隨時退訂，每則簡訊都會說明退訂方式。"
            }
          }
        },
        {
          "column": "offers_ok",
          "phone": "mobile",
          "class": "marketing",
          "wording": {
            "version": 1,
            "text": {
              "en-US": "Text me offers from {hotel}\nOptional. You can stop at any time; each text tells you how.",
              "de-DE": "Angebote von {hotel} per SMS\nFreiwillig. Sie können jederzeit abbestellen; jede SMS sagt Ihnen, wie.",
              "fr-FR": "M'envoyer par SMS les offres de {hotel}\nFacultatif. Vous pouvez arrêter à tout moment ; chaque SMS vous indique comment.",
              "da-DK": "Send mig tilbud fra {hotel} på sms\nFrivilligt. Du kan stoppe når som helst; hver sms fortæller dig hvordan.",
              "cs-CZ": "Posílejte mi SMS s nabídkami od {hotel}\nNepovinné. Kdykoli můžete přestat; každá SMS vám řekne jak.",
              "ar-EG": "أرسلوا لي عروض {hotel} برسائل نصية\nاختياري. يمكنك الإيقاف في أي وقت، وكل رسالة توضح لك الطريقة.",
              "zh-CN": "通过短信向我发送{hotel}的优惠\n可选。您可随时退订，每条短信都会说明退订方式。",
              "zh-TW": "以簡訊傳送{hotel}的優惠給我\n可選。您可隨時退訂，每則簡訊都會說明退訂方式。"
            }
          }
        }
      ],
      "shareLink": "link_token",
      "agrees": [
        {
          "column": "guests",
          "lte": {
            "via": "room_type_id",
            "column": "sleeps"
          }
        },
        {
          "column": "guests",
          "lte": {
            "via": "room_id",
            "column": "sleeps"
          }
        }
      ],
      "anonymous": {
        "perValue": {
          "columns": [
            "email"
          ],
          "n": 10
        },
        "perKeyHour": 300,
        "perIpHour": 10,
        "plainText": [
          "first_name",
          "last_name"
        ]
      },
      "children": {
        "stay_extras": {
          "via": "stay_id",
          "writable": [
            "extra_id"
          ],
          "select": [
            "id",
            "extra_id",
            "state",
            "label",
            "each",
            "per",
            "nights",
            "guests",
            "amount",
            "discount"
          ],
          "max": 8
        },
        "stay_codes": {
          "via": "stay_id",
          "writable": [
            "typed"
          ],
          "select": [
            "id"
          ],
          "max": 12
        }
      },
      "dryRun": true,
      "expect": "total",
      "clientKey": "client_key",
      "requireSetting": [
        {
          "table": "settings",
          "column": "pay_at_booking",
          "in": [
            "required"
          ]
        }
      ],
      "requirePayments": "off"
    }
  ],
  "roles": [
    {
      "key": "front-desk",
      "grants": {
        "settings": [
          "read"
        ],
        "house_notes": [
          "read"
        ],
        "room_types": [
          "read"
        ],
        "room_type_features": [
          "read"
        ],
        "rooms": [
          "read",
          "update"
        ],
        "room_closures": [
          "read",
          "create",
          "update"
        ],
        "rate_rules": [
          "read"
        ],
        "extras": [
          "read"
        ],
        "charge_items": [
          "read"
        ],
        "customers": [
          "read",
          "read_pii"
        ],
        "stays": [
          "read",
          "read_pii",
          "create",
          "update"
        ],
        "stay_extras": [
          "read",
          "create",
          "update"
        ],
        "stay_codes": [
          "read",
          "create"
        ],
        "charges": [
          "read",
          "create"
        ],
        "stay_credits": [
          "read",
          "create",
          "update"
        ],
        "payments": [
          "read",
          "create"
        ]
      },
      "limits": {
        "stay_credits": {
          "writable": [
            "void_reason"
          ],
          "creatable": [
            "stay_id",
            "reason",
            "label",
            "from_date",
            "to_date",
            "room_type_id",
            "extras_nightly",
            "recorded_by",
            "created_at",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by"
          ]
        },
        "charges": {
          "creatable": [
            "stay_id",
            "charge_item_id",
            "label",
            "amount",
            "note",
            "charged_on",
            "recorded_by",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by"
          ]
        },
        "stays": {
          "writable": [
            "status",
            "room_type_id",
            "room_id",
            "arrive",
            "depart",
            "guests",
            "first_name",
            "last_name",
            "email",
            "mobile",
            "arrival_time",
            "note",
            "bill_to",
            "expect_by",
            "language",
            "folio_sent_at",
            "folio_so_far_at",
            "cancel_code",
            "customer_id",
            "texts_ok"
          ],
          "creatable": [
            "status",
            "room_type_id",
            "room_id",
            "arrive",
            "depart",
            "guests",
            "first_name",
            "last_name",
            "email",
            "mobile",
            "arrival_time",
            "note",
            "bill_to",
            "expect_by",
            "language",
            "folio_sent_at",
            "folio_so_far_at",
            "cancel_code",
            "customer_id",
            "texts_ok",
            "channel",
            "told_reviews"
          ],
          "writableValues": {
            "status": [
              "booked",
              "in_house",
              "departed",
              "cancelled",
              "no_show"
            ],
            "cancel_code": [
              "guest_asked",
              "house"
            ]
          }
        },
        "stay_extras": {
          "writable": [
            "state"
          ],
          "creatable": [
            "stay_id",
            "extra_id",
            "state"
          ]
        },
        "stay_codes": {
          "readable": [
            "id",
            "stay_id",
            "code_id",
            "voucher_id",
            "removed_at",
            "created_at"
          ],
          "creatable": [
            "stay_id",
            "typed"
          ]
        },
        "payments": {
          "readable": [
            "id",
            "stay_id",
            "kind",
            "amount",
            "method",
            "reference",
            "note",
            "signed",
            "paid_on",
            "recorded_at",
            "recorded_by",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by",
            "settle_as",
            "card_id",
            "card_last4",
            "card_balance_after",
            "asked",
            "client_key",
            "against_id",
            "payment_ref",
            "provider",
            "payment_last4",
            "refunded_elsewhere",
            "refund_of",
            "refund_ref",
            "refund_state",
            "automatic",
            "online_taken",
            "online_back"
          ],
          "creatable": [
            "stay_id",
            "kind",
            "amount",
            "method",
            "reference",
            "note",
            "card_code",
            "asked",
            "against_id",
            "client_key"
          ],
          "creatableValues": {
            "method": [
              "card",
              "cash",
              "transfer",
              "gift_card"
            ]
          }
        },
        "rooms": {
          "writable": [
            "status",
            "note"
          ],
          "writableValues": {
            "status": [
              "ready",
              "cleaning"
            ]
          }
        },
        "room_closures": {
          "writable": [
            "to_date",
            "reason",
            "active"
          ]
        }
      }
    },
    {
      "key": "housekeeping",
      "grants": {
        "rooms": [
          "read",
          "update"
        ],
        "room_types": [
          "read"
        ],
        "room_closures": [
          "read"
        ],
        "extras": [
          "read"
        ],
        "stays": [
          "read"
        ],
        "stay_extras": [
          "read"
        ]
      },
      "limits": {
        "rooms": {
          "writable": [
            "status"
          ],
          "writableValues": {
            "status": [
              "ready",
              "cleaning"
            ]
          }
        },
        "stays": {
          "readable": [
            "room_id",
            "arrive",
            "depart",
            "status"
          ]
        },
        "stay_extras": {
          "readable": [
            "stay_id",
            "extra_id",
            "state"
          ]
        }
      }
    },
    {
      "key": "manager",
      "grants": {
        "settings": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "house_notes": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "room_types": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "room_type_features": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "rooms": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "room_closures": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "rate_rules": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "extras": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "charge_items": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "customers": [
          "read",
          "create",
          "update",
          "delete",
          "read_pii"
        ],
        "stays": [
          "read",
          "create",
          "update",
          "delete",
          "read_pii"
        ],
        "stay_extras": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "stay_codes": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "charges": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "stay_credits": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "payments": [
          "read",
          "create",
          "update",
          "delete"
        ],
        "messages": [
          "read",
          "create",
          "update",
          "read_pii"
        ]
      },
      "limits": {
        "stay_codes": {
          "readable": [
            "id",
            "stay_id",
            "code_id",
            "voucher_id",
            "removed_at",
            "created_at"
          ]
        },
        "payments": {
          "readable": [
            "id",
            "stay_id",
            "kind",
            "amount",
            "method",
            "reference",
            "note",
            "signed",
            "paid_on",
            "recorded_at",
            "recorded_by",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by",
            "settle_as",
            "card_id",
            "card_last4",
            "card_balance_after",
            "asked",
            "client_key",
            "against_id",
            "payment_ref",
            "provider",
            "payment_last4",
            "refunded_elsewhere",
            "refund_of",
            "refund_ref",
            "refund_state",
            "automatic",
            "online_taken",
            "online_back"
          ],
          "writable": [
            "stay_id",
            "kind",
            "amount",
            "method",
            "reference",
            "note",
            "paid_on",
            "recorded_at",
            "recorded_by",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by",
            "card_code",
            "asked",
            "client_key",
            "against_id",
            "refund_of"
          ],
          "creatable": [
            "stay_id",
            "kind",
            "amount",
            "method",
            "reference",
            "note",
            "paid_on",
            "recorded_at",
            "recorded_by",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by",
            "card_code",
            "asked",
            "client_key",
            "against_id",
            "refund_of"
          ]
        },
        "stays": {
          "writable": [
            "ref_seq",
            "ref",
            "status",
            "room_type_id",
            "room_id",
            "arrive",
            "depart",
            "guests",
            "first_name",
            "last_name",
            "email",
            "mobile",
            "arrival_time",
            "note",
            "bill_to",
            "expect_by",
            "language",
            "channel",
            "tax_rate",
            "tax_label",
            "late_cancel",
            "cancel_code",
            "cancel_by",
            "dates_set_at",
            "arrive_at",
            "created_at",
            "checked_in_at",
            "checked_in_by",
            "checked_out_at",
            "checked_out_by",
            "cancelled_at",
            "cancelled_by",
            "folio_sent_at",
            "folio_so_far_at",
            "no_show_marked_at",
            "customer_id",
            "link_token",
            "link_stopped",
            "client_key",
            "texts_ok"
          ],
          "creatable": [
            "ref_seq",
            "ref",
            "status",
            "room_type_id",
            "room_id",
            "arrive",
            "depart",
            "guests",
            "first_name",
            "last_name",
            "email",
            "mobile",
            "arrival_time",
            "note",
            "bill_to",
            "expect_by",
            "language",
            "channel",
            "tax_rate",
            "tax_label",
            "late_cancel",
            "cancel_code",
            "cancel_by",
            "dates_set_at",
            "arrive_at",
            "created_at",
            "checked_in_at",
            "checked_in_by",
            "checked_out_at",
            "checked_out_by",
            "cancelled_at",
            "cancelled_by",
            "folio_sent_at",
            "folio_so_far_at",
            "no_show_marked_at",
            "customer_id",
            "link_token",
            "link_stopped",
            "client_key",
            "texts_ok",
            "told_reviews"
          ]
        },
        "stay_extras": {
          "writable": [
            "stay_id",
            "extra_id",
            "state",
            "label",
            "each",
            "per",
            "nights",
            "guests",
            "added_at"
          ],
          "creatable": [
            "stay_id",
            "extra_id",
            "state",
            "label",
            "each",
            "per",
            "nights",
            "guests",
            "added_at"
          ]
        },
        "charges": {
          "writable": [
            "stay_id",
            "charge_item_id",
            "label",
            "amount",
            "note",
            "charged_on",
            "recorded_by",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by"
          ],
          "creatable": [
            "stay_id",
            "charge_item_id",
            "label",
            "amount",
            "note",
            "charged_on",
            "recorded_by",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by"
          ]
        },
        "stay_credits": {
          "writable": [
            "stay_id",
            "reason",
            "label",
            "from_date",
            "to_date",
            "room_type_id",
            "extras_nightly",
            "recorded_by",
            "created_at",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by"
          ],
          "creatable": [
            "stay_id",
            "reason",
            "label",
            "from_date",
            "to_date",
            "room_type_id",
            "extras_nightly",
            "recorded_by",
            "created_at",
            "voided",
            "void_reason",
            "voided_at",
            "voided_by"
          ]
        }
      }
    }
  ],
  "producers": [
    {
      "kind": "stay-made",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onCreate": {
        "table": "stays",
        "where": {
          "column": "channel",
          "eq": "online"
        }
      },
      "holdSeconds": 5,
      "dropWhen": [
        {
          "column": "status",
          "in": [
            "pending_payment",
            "cancelled"
          ],
          "reason": "no-longer-needed"
        }
      ],
      "payments": "off"
    },
    {
      "kind": "stay-made",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "status",
        "to": "booked",
        "where": {
          "column": "channel",
          "eq": "online"
        }
      },
      "holdSeconds": 5,
      "dropWhen": [
        {
          "column": "status",
          "in": [
            "pending_payment",
            "cancelled"
          ],
          "reason": "no-longer-needed"
        }
      ],
      "payments": "off"
    },
    {
      "kind": "stay-made-pay",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onCreate": {
        "table": "stays",
        "where": {
          "column": "channel",
          "eq": "online"
        }
      },
      "holdSeconds": 5,
      "dropWhen": [
        {
          "column": "status",
          "in": [
            "pending_payment",
            "cancelled"
          ],
          "reason": "no-longer-needed"
        }
      ],
      "payments": "on"
    },
    {
      "kind": "stay-made-pay",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "status",
        "to": "booked",
        "where": {
          "column": "channel",
          "eq": "online"
        }
      },
      "holdSeconds": 5,
      "dropWhen": [
        {
          "column": "status",
          "in": [
            "pending_payment",
            "cancelled"
          ],
          "reason": "no-longer-needed"
        }
      ],
      "payments": "on"
    },
    {
      "kind": "stay-made-desk",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onCreate": {
        "table": "stays",
        "where": {
          "column": "channel",
          "eq": "desk"
        }
      }
    },
    {
      "kind": "stay-cancelled-self",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "status",
        "to": "cancelled",
        "where": {
          "column": "cancel_code",
          "eq": "self"
        }
      },
      "holdSeconds": 30,
      "dropWhen": [
        {
          "column": "late_cancel",
          "eq": true,
          "reason": "no-longer-needed"
        }
      ]
    },
    {
      "kind": "stay-cancelled-self-late",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "late_cancel",
        "to": true,
        "where": {
          "column": "cancel_code",
          "eq": "self"
        }
      }
    },
    {
      "kind": "stay-cancelled-desk",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "status",
        "to": "cancelled",
        "where": {
          "column": "cancel_code",
          "eq": "guest_asked"
        }
      },
      "holdSeconds": 30,
      "dropWhen": [
        {
          "column": "late_cancel",
          "eq": true,
          "reason": "no-longer-needed"
        }
      ]
    },
    {
      "kind": "stay-cancelled-desk-late",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "late_cancel",
        "to": true,
        "where": {
          "column": "cancel_code",
          "eq": "guest_asked"
        }
      }
    },
    {
      "kind": "stay-cancelled-house",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "status",
        "to": "cancelled",
        "where": {
          "column": "cancel_code",
          "eq": "house"
        }
      }
    },
    {
      "kind": "stay-no-show",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "status",
        "to": "no_show"
      }
    },
    {
      "kind": "stay-dates-changed",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "columns": [
          "arrive",
          "depart"
        ],
        "changed": true,
        "where": {
          "column": "status",
          "eq": "booked"
        }
      },
      "repeat": true,
      "was": [
        "arrive",
        "depart",
        "total"
      ]
    },
    {
      "kind": "stay-folio",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "columns": [
          "folio_sent_at"
        ],
        "changed": true
      },
      "repeat": true
    },
    {
      "kind": "stay-folio-owing",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "columns": [
          "folio_so_far_at"
        ],
        "changed": true
      },
      "repeat": true,
      "payments": "off"
    },
    {
      "kind": "stay-folio-owing-pay",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "onChange": {
        "table": "stays",
        "columns": [
          "folio_so_far_at"
        ],
        "changed": true
      },
      "repeat": true,
      "payments": "on"
    },
    {
      "kind": "stay-arriving",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_emails_on"
        }
      },
      "before": {
        "table": "stays",
        "at": "arrive_at",
        "lead": {
          "via": "room_type_id",
          "table": "room_types",
          "column": "arrival_hours",
          "fallback": {
            "table": "settings",
            "column": "arrival_hours"
          },
          "max": 72,
          "at": "10:00"
        },
        "where": {
          "column": "status",
          "eq": "booked"
        }
      }
    },
    {
      "kind": "stay-arriving-text",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_texts_on"
        }
      },
      "before": {
        "table": "stays",
        "at": "arrive_at",
        "lead": {
          "via": "room_type_id",
          "table": "room_types",
          "column": "arrival_hours",
          "fallback": {
            "table": "settings",
            "column": "arrival_hours"
          },
          "max": 72,
          "at": "10:00"
        },
        "where": {
          "column": "status",
          "eq": "booked"
        }
      }
    },
    {
      "kind": "stay-dates-changed-text",
      "link": "stay_id",
      "gate": {
        "setting": {
          "table": "settings",
          "column": "guest_texts_on"
        }
      },
      "onChange": {
        "table": "stays",
        "columns": [
          "arrive",
          "depart"
        ],
        "changed": true,
        "where": {
          "column": "status",
          "eq": "booked"
        }
      },
      "repeat": true
    },
    {
      "kind": "review-request",
      "link": "stay_id",
      "gate": {
        "feature": "reviews",
        "setting": {
          "table": "settings",
          "column": "reviews_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "status",
        "to": "departed",
        "where": {
          "column": "review_ask",
          "eq": 1
        }
      },
      "due": {
        "date": "checked_out_at",
        "days": 1,
        "at": "10:00"
      },
      "supersede": "review",
      "dropWhen": [
        {
          "column": "review_ask",
          "eq": 0,
          "reason": "no-longer-needed"
        }
      ]
    },
    {
      "kind": "review-reminder",
      "link": "stay_id",
      "gate": {
        "feature": "reviews",
        "setting": {
          "table": "settings",
          "column": "reviews_on"
        }
      },
      "onChange": {
        "table": "stays",
        "column": "status",
        "to": "departed",
        "where": {
          "column": "review_ask",
          "eq": 1
        }
      },
      "due": {
        "date": "checked_out_at",
        "days": 5,
        "at": "10:00"
      },
      "supersede": "review",
      "dropWhen": [
        {
          "column": "review_ask",
          "eq": 0,
          "reason": "no-longer-needed"
        }
      ]
    }
  ],
  "kinds": {
    "stay-made": "hotel-stay-made",
    "stay-made-desk": "hotel-stay-made-desk",
    "stay-cancelled-self": "hotel-stay-cancelled-self",
    "stay-cancelled-self-late": "hotel-stay-cancelled-self-late",
    "stay-cancelled-desk": "hotel-stay-cancelled-desk",
    "stay-cancelled-desk-late": "hotel-stay-cancelled-desk-late",
    "stay-cancelled-house": "hotel-stay-cancelled-house",
    "stay-no-show": "hotel-stay-no-show",
    "stay-dates-changed": "hotel-stay-dates-changed",
    "stay-new-link": "hotel-stay-new-link",
    "stay-folio": "hotel-stay-folio",
    "stay-folio-owing": "hotel-stay-folio-owing",
    "stay-made-pay": "hotel-stay-made-pay",
    "stay-folio-owing-pay": "hotel-stay-folio-owing-pay",
    "stay-arriving": "hotel-stay-arriving",
    "review-request": "hotel-review-request",
    "review-reminder": "hotel-review-reminder",
    "stay-arriving-text": "hotel-stay-arriving-text",
    "stay-dates-changed-text": "hotel-stay-dates-changed-text"
  },
  "channels": {
    "stay-arriving-text": "sms",
    "stay-dates-changed-text": "sms"
  }
} as const;
