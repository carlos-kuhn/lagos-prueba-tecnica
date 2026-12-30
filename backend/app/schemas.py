from pydantic import BaseModel, Field


class ListItem(BaseModel):
    category: str = Field(min_length=1)
    quantity: int = Field(default=1, gt=0, le=50)


class OptimizeRequest(BaseModel):
    budget: int = Field(gt=0, le=500_000)
    items: list[ListItem] = Field(min_length=1, max_length=30)